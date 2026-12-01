#!/usr/bin/env node
// Stop hook for THIS repo: the turn cannot end while the verify command fails.
// This is the "give Claude a way to verify its work" loop, made deterministic.
//
// - The command comes from .claude/verify (same format as cursor-agent-swarm):
//   an optional "# timeout: <seconds>" line, then the command line(s).
// - If nothing changed since the last pass (same HEAD, same working tree), it
//   skips the run, so a question-only turn stays fast.
// - On failure it blocks the stop and hands Claude the tail of the output.
// - After 3 identical failures in a row it lets the turn end with a warning,
//   so a problem the agent cannot fix does not loop. (Claude Code also caps
//   stop-hook continuations at 8.)
// - Each run adds one line to .claude/logs/stop-gate.log (gitignored).
//
// If your user-level settings already run .claude/verify at Stop, remove this
// hook from .claude/settings.json so verify does not run twice. KICKOFF.md step 0 checks.

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_IDENTICAL = 3;
const TAIL_CHARS = 4000;

export function readVerifyFile(root) {
  const file = path.join(root, ".claude", "verify");
  if (!existsSync(file)) return null;
  let timeout = 300;
  const commands = [];
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    const t = line.match(/^#\s*timeout:\s*(\d+)/i);
    if (t) timeout = Number(t[1]);
    else if (line && !line.startsWith("#")) commands.push(line);
  }
  return commands.length ? { command: commands.join(" && "), timeout } : null;
}

function git(root, args) {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout : null;
}

// Same HEAD and same working tree as the last pass means nothing to re-check.
export function treeKey(root) {
  const head = git(root, ["rev-parse", "HEAD"]);
  const status = git(root, ["status", "--porcelain", "--untracked-files=all"]);
  const diff = git(root, ["diff", "HEAD"]);
  if (head === null || status === null || diff === null) return null;
  return createHash("sha256").update(head).update(status).update(diff).digest("hex");
}

function loadState(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

export function runGate(root, input = {}) {
  const verify = readVerifyFile(root);
  if (!verify) return { action: "allow", note: "no .claude/verify" };
  const logDir = path.join(root, ".claude", "logs");
  const stateFile = path.join(logDir, "stop-gate.json");
  mkdirSync(logDir, { recursive: true });
  const state = loadState(stateFile);
  const key = treeKey(root);
  const log = (msg) => appendFileSync(path.join(logDir, "stop-gate.log"), `${new Date().toISOString()} ${msg}\n`);

  if (key && key === state.lastPassKey) {
    log("skip: unchanged since last pass");
    return { action: "allow", note: "unchanged since last pass" };
  }

  const started = Date.now();
  const r = spawnSync(verify.command, {
    cwd: root,
    shell: true,
    encoding: "utf8",
    timeout: verify.timeout * 1000,
    maxBuffer: 64 * 1024 * 1024,
  });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (r.status === 0) {
    writeFileSync(stateFile, JSON.stringify({ lastPassKey: key }));
    log(`pass in ${seconds}s`);
    return { action: "allow", note: "verify passed" };
  }

  const output = `${r.stdout || ""}${r.stderr || ""}`.trim();
  const tail = r.error ? `verify did not finish: ${r.error.message}` : output.slice(-TAIL_CHARS);
  const failHash = createHash("sha256").update(tail).digest("hex");
  const failCount = state.failHash === failHash ? (state.failCount || 0) + 1 : 1;
  writeFileSync(stateFile, JSON.stringify({ failHash, failCount }));
  log(`fail ${failCount}/${MAX_IDENTICAL} in ${seconds}s (stop_hook_active=${Boolean(input.stop_hook_active)})`);

  if (failCount >= MAX_IDENTICAL) {
    return {
      action: "allow",
      note: `\`${verify.command}\` failed ${failCount} times in a row with the same output. The turn may end, but the repo is red: fix it first next turn.`,
    };
  }
  return {
    action: "block",
    reason: `\`${verify.command}\` failed. Fix the cause before you finish; do not weaken the check.\n\n${tail}`,
  };
}

function main() {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    // No or bad input: still run the gate.
  }
  const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  const result = runGate(root, input);
  if (result.action === "block") {
    process.stdout.write(JSON.stringify({ decision: "block", reason: result.reason }));
  } else if (result.note && result.note.includes("repo is red")) {
    process.stdout.write(JSON.stringify({ systemMessage: result.note }));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
