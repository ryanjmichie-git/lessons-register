#!/usr/bin/env node
// Stop gate (spec 03): a Claude Code Stop hook. The turn cannot end while the
// verify command fails.
//
// - The command is `verify` from .lessons-register.json at the repo root, else
//   `npm run verify` when package.json has a verify script. With neither, the gate
//   is idle and says so. A config it cannot use runs nothing and says so.
// - On failure it blocks the stop and hands Claude the tail of the output.

import { spawn, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG = ".lessons-register.json";
const TAIL_CHARS = 4000;
const DEFAULT_TIMEOUT_SECONDS = 300;

const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE)$/i.test(key)));

function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, env: gitEnv, maxBuffer: 1024 * 1024 * 1024, windowsHide: true });
  return r.status === 0 ? r.stdout : null;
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
    raw = JSON.parse(text.replace(/^﻿/, ""));
  } catch (error) {
    return { error: `cannot be parsed as JSON (${error.message})` };
  }
  if (
    raw === null ||
    typeof raw !== "object" ||
    Array.isArray(raw) ||
    ("verify" in raw && !(typeof raw.verify === "string" && raw.verify.trim() !== "")) ||
    ("verifyTimeoutSeconds" in raw && !(typeof raw.verifyTimeoutSeconds === "number" && Number.isFinite(raw.verifyTimeoutSeconds) && raw.verifyTimeoutSeconds > 0))
  ) {
    return { error: 'must be an object where "verify" is a non-empty string and "verifyTimeoutSeconds" a number above 0' };
  }
  return { verify: raw.verify, timeout: raw.verifyTimeoutSeconds };
}

function npmVerify(root) {
  try {
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
    return typeof pkg?.scripts?.verify === "string" ? "npm run verify" : null;
  } catch {
    return null;
  }
}

// Runs the command through the platform shell; stdout and stderr in arrival order.
function run(command, cwd) {
  return new Promise((resolve) => {
    const child = spawn(command, { cwd, shell: true, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let output = "";
    const add = (chunk) => {
      output = (output + chunk).slice(-TAIL_CHARS);
    };
    child.stdout.setEncoding("utf8").on("data", add);
    child.stderr.setEncoding("utf8").on("data", add);
    child.on("error", (error) => resolve({ code: null, output: `${output}\n${error.message}`.slice(-TAIL_CHARS) }));
    child.on("close", (code) => resolve({ code, output }));
  });
}

async function gate(start) {
  const root = repoRoot(start);
  const config = readConfig(root);
  if (config.error) {
    return { systemMessage: `Stop gate: ${CONFIG} ${config.error}. Verify did not run. Fix the file on a lesson/* branch.` };
  }
  const command = config.verify ?? npmVerify(root);
  if (command === null) {
    return { systemMessage: `Stop gate idle: no verify command. Set "verify" in ${CONFIG}, or add a "verify" script to package.json.` };
  }
  const r = await run(command, root);
  if (r.code === 0) return null;
  return {
    decision: "block",
    reason: `\`${command}\` failed. Fix the cause before you finish; do not weaken, skip or delete the check.\n\n${r.output.trim()}`,
  };
}

async function main() {
  // Windows: never run a git.exe, node.exe or npm.cmd from the folder being checked.
  process.env.NoDefaultCurrentDirectoryInExePath = "1";
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8")) ?? {};
  } catch {
    // No or bad input: still run the gate.
  }
  const start = process.env.CLAUDE_PROJECT_DIR || (typeof input.cwd === "string" && input.cwd) || process.cwd();
  const result = await gate(start);
  if (result) process.stdout.write(JSON.stringify(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
