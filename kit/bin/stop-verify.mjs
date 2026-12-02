#!/usr/bin/env node
// Stop gate (spec 03): a Claude Code Stop hook. The turn cannot end while the
// verify command fails.
//
// - The command is `verify` from .lessons-register.json at the repo root, else
//   `npm run verify` when package.json has a verify script. With neither, the gate
//   is idle and says so. A config it cannot use runs nothing and says so.
// - On failure it blocks the stop and hands Claude the tail of the output.
// - If HEAD and the working tree are as they were at the last pass, it skips the run.
// - State and one log line per run go to .claude/logs/, a folder that ignores itself.
// - It never loops: after 3 identical failures in a row (numbers ignored), or after
//   8 blocks in one turn, it lets the turn end with a message that the repo is red.
//   Claude Code's own cap of 8 resets whenever Claude calls a tool.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG = ".lessons-register.json";
const TAIL_CHARS = 4000;
const DEFAULT_TIMEOUT_SECONDS = 300;
const MAX_TIMEOUT_SECONDS = 2147483; // setTimeout's limit, 2^31 - 1 ms
const PIPE_GRACE_MS = 1000;
const MAX_IDENTICAL = 3;
const MAX_BLOCKS_PER_TURN = 8;

const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE)$/i.test(key)));

function git(cwd, args, input) {
  const r = spawnSync("git", args, { cwd, input, env: gitEnv, maxBuffer: 1024 * 1024 * 1024, windowsHide: true });
  return r.status === 0 ? r.stdout : null;
}

function sha256(...parts) {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part).update("\0");
  return hash.digest("hex");
}

// HEAD, the index and the working tree, untracked files' contents included
// (the diff's `index` line carries the hash of each changed file, binary ones too).
// No git, no commit yet, any git error, or a submodule: null, so verify runs.
function fingerprint(root, command, seconds) {
  // What status and diff report about a submodule depends on .gitmodules and git
  // config, so with one there is nothing safe to compare.
  const index = git(root, ["ls-files", "-z", "--stage"]);
  if (index === null || index.toString("utf8").split("\0").some((entry) => entry.startsWith("160000 "))) return null;
  // The gate's own files stay out even when .claude/logs/.gitignore does not hide them.
  const own = ["--", ".", ":(exclude).claude/logs/stop-verify.json", ":(exclude).claude/logs/stop-verify.log"];
  const parts = [
    git(root, ["rev-parse", "--verify", "-q", "HEAD"]),
    git(root, ["status", "--porcelain", "-z", "--untracked-files=all", ...own]),
    git(root, ["diff", "HEAD", "--no-ext-diff", "--no-textconv", "--no-color", ...own]),
  ];
  const untracked = git(root, ["ls-files", "-z", "--others", "--exclude-standard", ...own]);
  if (untracked === null || parts.includes(null)) return null;
  const names = untracked.toString("utf8").split("\0").filter(Boolean);
  const blobs = names.length === 0 ? "" : git(root, ["hash-object", "--no-filters", "--stdin-paths"], names.join("\n"));
  if (blobs === null) return null;
  return sha256(command, String(seconds), ...parts, blobs);
}

function loadState(file) {
  try {
    const state = JSON.parse(readFileSync(file, "utf8"));
    return state !== null && typeof state === "object" ? state : {};
  } catch {
    return {};
  }
}

// JSON as Windows editors may save it: with or without a byte order mark.
function parseJson(text) {
  return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
}

function repoRoot(start) {
  const top = git(start, ["rev-parse", "--show-toplevel"]);
  return top === null ? start : path.resolve(top.toString("utf8").trim());
}

// { verify?, timeout? } or { error }.
function readConfig(root) {
  let text;
  try {
    text = readFileSync(path.join(root, CONFIG), "utf8");
  } catch (error) {
    return error.code === "ENOENT" ? {} : { error: `cannot be read (${error.code ?? error.message})` };
  }
  let raw;
  try {
    raw = parseJson(text);
  } catch (error) {
    return { error: `cannot be parsed as JSON (${error.message})` };
  }
  // One line only: cmd.exe would run just the first line of several, and a NUL
  // cannot be passed to a process. A timer cannot hold more than MAX_TIMEOUT_SECONDS.
  if (
    raw === null ||
    typeof raw !== "object" ||
    Array.isArray(raw) ||
    ("verify" in raw && !(typeof raw.verify === "string" && raw.verify.trim() !== "" && !/[\r\n\0]/.test(raw.verify))) ||
    ("verifyTimeoutSeconds" in raw && !(typeof raw.verifyTimeoutSeconds === "number" && raw.verifyTimeoutSeconds >= 1 && raw.verifyTimeoutSeconds <= MAX_TIMEOUT_SECONDS))
  ) {
    return { error: `must be an object where "verify" is a one-line command and "verifyTimeoutSeconds" a number from 1 to ${MAX_TIMEOUT_SECONDS}` };
  }
  return { verify: raw.verify, timeout: raw.verifyTimeoutSeconds };
}

function npmVerify(root) {
  try {
    const pkg = parseJson(readFileSync(path.join(root, "package.json"), "utf8"));
    return typeof pkg?.scripts?.verify === "string" ? "npm run verify" : null;
  } catch {
    return null;
  }
}

// Runs the command through the platform shell; stdout and stderr in arrival order.
// `shape` is the tail with every run of digits (timings, line numbers, PIDs) made
// one "#" as it arrives, so the same failure gives the same shape however long the
// numbers are, even when the output is longer than the tail.
// On timeout the whole tree goes: the shell, npm, and the test runners under them.
// The shell's exit code decides. A process it left running may hold the output
// open, so the gate reads for PIPE_GRACE_MS more after the shell exits, then stops.
// Verify runs as it would in a terminal: without NoDefaultCurrentDirectoryInExePath,
// so on Windows a script in the repo root is found by its bare name.
function run(command, cwd, seconds) {
  return new Promise((resolve) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toLowerCase() !== "nodefaultcurrentdirectoryinexepath"));
    const child = spawn(command, { cwd, env, shell: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let output = "";
    let shape = "";
    let timedOut = false;
    let code = null;
    let grace;
    const add = (chunk) => {
      output = (output + chunk).slice(-TAIL_CHARS);
      shape = (shape + chunk).replace(/[\d#]*\d[\d#]*/g, "#").slice(-TAIL_CHARS);
    };
    const finish = () => {
      clearTimeout(timer);
      clearTimeout(grace);
      resolve({ code, output, shape, timedOut });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child.pid);
    }, seconds * 1000);
    child.stdout.setEncoding("utf8").on("data", add);
    child.stderr.setEncoding("utf8").on("data", add);
    child.on("error", (error) => {
      add(`\n${error.message}`);
      finish();
    });
    child.on("exit", (exitCode) => {
      code = exitCode;
      clearTimeout(timer);
      grace = setTimeout(() => {
        child.stdout.destroy();
        child.stderr.destroy();
        finish();
      }, PIPE_GRACE_MS);
    });
    child.on("close", finish);
  });
}

function killTree(pid) {
  if (process.platform === "win32") {
    const taskkill = path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "taskkill.exe");
    spawnSync(taskkill, ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
  } else {
    try {
      process.kill(-pid, "SIGKILL"); // the shell leads its own process group (detached)
    } catch {
      // The group is already gone.
    }
  }
}

async function gate(start, active) {
  if (!existsSync(start)) return { systemMessage: `Stop gate: the project folder ${start} does not exist. Verify did not run.` };
  const root = repoRoot(start);
  const logDir = path.join(root, ".claude", "logs");
  const stateFile = path.join(logDir, "stop-verify.json");
  const logFile = path.join(logDir, "stop-verify.log");
  const ignoreFile = path.join(logDir, ".gitignore");
  try {
    // Nothing the gate writes may lead outside the repo: .claude and .claude/logs
    // must resolve inside it, and the three files must be plain files, not a link
    // of any kind, nor a folder (which opens for appending on Windows).
    const realRoot = realpathSync.native(root);
    const inRepo = (folder) => {
      const rel = path.relative(realRoot, realpathSync.native(folder));
      return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
    };
    const claudeDir = path.join(root, ".claude");
    if (existsSync(claudeDir) && !inRepo(claudeDir)) throw new Error(".claude leads outside the repository");
    mkdirSync(logDir, { recursive: true });
    if (!inRepo(logDir)) throw new Error(".claude/logs leads outside the repository");
    for (const file of [ignoreFile, stateFile, logFile]) {
      const kind = lstatSync(file, { throwIfNoEntry: false });
      if (kind && (!kind.isFile() || kind.nlink > 1)) throw new Error(`${path.basename(file)} is not a plain file`);
    }
    // The folder ignores itself, so the gate's files stay out of git status.
    if (!existsSync(ignoreFile)) writeFileSync(ignoreFile, "*\n");
    appendFileSync(stateFile, "");
    appendFileSync(logFile, "");
  } catch (error) {
    return { systemMessage: `Stop gate: cannot keep its state in ${logDir} (${error.code ?? error.message}). Verify did not run.` };
  }
  // The gate's own files never crash it, even if they change while verify runs: the
  // log is best effort, and a block needs its count saved, or the gate could loop.
  const log = (what) => {
    try {
      appendFileSync(logFile, `${new Date().toISOString()} ${what} (stop_hook_active=${active})\n`);
    } catch {
      // Best effort.
    }
  };
  const save = (state) => {
    try {
      writeFileSync(stateFile, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };

  const config = readConfig(root);
  if (config.error) {
    log(`config error: ${config.error}`);
    return { systemMessage: `Stop gate: ${CONFIG} ${config.error}. Verify did not run. Fix the file on a lesson/* branch.` };
  }
  const command = config.verify ?? npmVerify(root);
  if (command === null) {
    log("idle: no verify command");
    return { systemMessage: `Stop gate idle: no verify command. Set "verify" in ${CONFIG}, or add a "verify" script to package.json.` };
  }
  const seconds = config.timeout ?? DEFAULT_TIMEOUT_SECONDS;
  const key = fingerprint(root, command, seconds);
  const state = loadState(stateFile);
  if (key !== null && key === state.passKey) {
    log("skip: unchanged since the last pass");
    return null;
  }

  const started = Date.now();
  const r = await run(command, root, seconds);
  const took = `${((Date.now() - started) / 1000).toFixed(1)}s`;
  if (r.code === 0 && !r.timedOut) {
    save({ passKey: key });
    log(`pass in ${took}`);
    return null;
  }
  const failed = r.timedOut ? `did not finish in ${seconds} s` : "failed";
  const failHash = sha256(failed, r.shape);
  const identical = state.failHash === failHash ? state.identical + 1 : 1;
  const blocks = active ? state.blocks ?? 0 : 0;
  if (identical >= MAX_IDENTICAL || blocks >= MAX_BLOCKS_PER_TURN) {
    save({ failHash, identical, blocks: 0 });
    log(`${failed} in ${took}: let go (${identical} identical, ${blocks} blocks this turn)`);
    const why = identical >= MAX_IDENTICAL ? `failed ${identical} times in a row with the same output` : `still fails after ${blocks} tries this turn`;
    return { systemMessage: `Stop gate: \`${command}\` ${why}. The repo is red; fix it next turn.` };
  }
  if (!save({ failHash, identical, blocks: blocks + 1 })) {
    log(`${failed} in ${took}: let go (cannot save the count)`);
    return { systemMessage: `Stop gate: \`${command}\` ${failed}, and the gate cannot save its count in ${stateFile}. The repo is red; fix it next turn.` };
  }
  log(`${failed} in ${took}: block (${identical} identical, block ${blocks + 1} this turn)`);
  return {
    decision: "block",
    reason: `\`${command}\` ${failed}. Fix the cause before you finish; do not weaken, skip or delete the check.\n\n${r.output.trim()}`,
  };
}

async function main() {
  // Windows: the gate's own git calls never run a git.exe from the folder being
  // checked. Verify is started without this (see run).
  process.env.NoDefaultCurrentDirectoryInExePath = "1";
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8")) ?? {};
  } catch {
    // No or bad input: still run the gate.
  }
  const start = process.env.CLAUDE_PROJECT_DIR || (typeof input.cwd === "string" && input.cwd) || process.cwd();
  const result = await gate(start, input.stop_hook_active === true);
  if (result) process.stdout.write(JSON.stringify(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
