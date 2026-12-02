// Tests for kit/bin/stop-verify.mjs, the Stop gate (spec 03). Each test runs the
// real CLI against its own temp folder, under a folder name with a space (R0.3).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const GATE = join(here, "..", "bin", "stop-verify.mjs");
const work = mkdtempSync(join(tmpdir(), "stop verify "));
after(() => rmSync(work, { recursive: true, force: true }));

let n = 0;
function folder() {
  n += 1;
  const dir = join(work, `r ${n}`);
  mkdirSync(dir);
  return dir;
}

function repo() {
  const dir = folder();
  const g = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", ...a], { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  writeFileSync(join(dir, "README.md"), "x\n");
  g("add", "-A");
  g("commit", "-q", "-m", "init");
  return { dir, g };
}

const write = (dir, name, text) => {
  mkdirSync(dirname(join(dir, name)), { recursive: true });
  writeFileSync(join(dir, name), text);
};
const config = (dir, value) => write(dir, ".lessons-register.json", typeof value === "string" ? value : JSON.stringify(value));
// A verify script; the command that runs it is `node check.cjs`.
const check = (dir, body) => write(dir, "check.cjs", `const fs = require("node:fs");\n${body}\n`);
const PASS = "process.exit(0);";
const FAIL = 'console.log("2 tests failed"); process.exit(1);';
// Counts its runs in count.txt, which git ignores through .git/info/exclude: the
// repos have no .gitignore, so the gate's own folder must keep itself out of git.
const COUNT = 'const f = "count.txt"; fs.writeFileSync(f, String(Number(fs.existsSync(f) ? fs.readFileSync(f, "utf8") : 0) + 1));';
const runs = (dir) => Number(readFileSync(join(dir, "count.txt"), "utf8"));
const logLines = (dir) => readFileSync(join(dir, ".claude", "logs", "stop-verify.log"), "utf8").trim().split("\n");

function counted(body = PASS) {
  const r = repo();
  config(r.dir, { verify: "node check.cjs" });
  check(r.dir, `${COUNT}\n${body}`);
  write(r.dir, ".git/info/exclude", "count.txt\n");
  r.g("add", "-A");
  r.g("commit", "-q", "-m", "verify");
  return r;
}

// Runs the gate as Claude Code would: JSON on stdin, CLAUDE_PROJECT_DIR set.
function stop(dir, input = {}, env = { CLAUDE_PROJECT_DIR: dir }) {
  const base = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CLAUDE_PROJECT_DIR|GIT_DIR|GIT_WORK_TREE|GIT_INDEX_FILE|NoDefaultCurrentDirectoryInExePath)$/i.test(key)));
  const r = spawnSync(process.execPath, [GATE], {
    cwd: work, // not this repo: a gate that ignored its input would otherwise run this repo's own verify
    input: typeof input === "string" ? input : JSON.stringify(input),
    encoding: "utf8",
    env: { ...base, ...env },
    timeout: 60000,
  });
  assert.equal(r.status, 0, r.error ? r.error.message : r.stderr);
  return r.stdout === "" ? null : JSON.parse(r.stdout);
}

// R3.1, decisions 1 to 3: which command runs, where, and when nothing runs.

test("R3.1: runs `verify` from the config in the repo root; a pass prints nothing", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'fs.writeFileSync("ran.txt", "yes"); process.exit(0);');
  mkdirSync(join(dir, "sub"));
  assert.equal(stop(join(dir, "sub")), null);
  assert.equal(readFileSync(join(dir, "ran.txt"), "utf8"), "yes", "verify runs in the repo root, not the session folder");
});

test("R3.1: with no config, runs `npm run verify` through the platform shell; its failure blocks", () => {
  const { dir } = repo();
  write(dir, "package.json", JSON.stringify({ scripts: { verify: "node check.cjs" } }));
  check(dir, 'fs.writeFileSync("ran.txt", "yes"); process.exit(0);');
  assert.equal(stop(dir), null);
  assert.equal(readFileSync(join(dir, "ran.txt"), "utf8"), "yes");
  check(dir, FAIL);
  const out = stop(dir);
  assert.equal(out.decision, "block", "BUG-055: npm's exit code reaches the gate");
  assert.match(out.reason, /`npm run verify` failed[\s\S]*2 tests failed/);
});

test("BUG-051: a package.json that starts with a byte order mark still names the verify script", () => {
  const { dir } = repo();
  write(dir, "package.json", `﻿${JSON.stringify({ scripts: { verify: "node check.cjs" } })}`);
  check(dir, FAIL);
  assert.equal(stop(dir).decision, "block");
});

test("BUG-055: a config with CRLF line ends and a byte order mark is read", () => {
  const { dir } = repo();
  config(dir, `﻿{\r\n  "verify": "node check.cjs"\r\n}\r\n`);
  check(dir, FAIL);
  assert.equal(stop(dir).decision, "block");
});

test("decision 1: without CLAUDE_PROJECT_DIR the stdin cwd is the start folder", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, FAIL);
  assert.equal(stop(dir, { cwd: dir }, {}).decision, "block");
});

test("decision 3: no verify command means the gate is idle and says so", () => {
  for (const pkg of [null, "{}", JSON.stringify({ scripts: { test: "x" } }), "{not json"]) {
    const { dir } = repo();
    if (pkg !== null) write(dir, "package.json", pkg);
    const out = stop(dir);
    assert.deepEqual(Object.keys(out), ["systemMessage"], String(pkg));
    assert.match(out.systemMessage, /idle/);
    assert.match(out.systemMessage, /"verify"/);
  }
});

test("decision 2: a bad config runs nothing and tells the person", () => {
  const bad = [
    "{not json",
    "[]",
    "null",
    JSON.stringify({ verify: "" }),
    JSON.stringify({ verify: 7 }),
    JSON.stringify({ verify: "node ok.cjs\nnode check.cjs" }), // BUG-050: cmd.exe would run the first line only
    JSON.stringify({ verify: "node check.cjs\r" }),
    JSON.stringify({ verify: "node check.cjs\u0000" }), // BUG-059: spawn would throw
    JSON.stringify({ verifyTimeoutSeconds: 0 }),
    JSON.stringify({ verifyTimeoutSeconds: "5" }),
    JSON.stringify({ verifyTimeoutSeconds: 0.5 }), // BUG-052: below 1 s
    JSON.stringify({ verifyTimeoutSeconds: 3000000 }), // BUG-052: past what a timer can hold
  ];
  for (const text of bad) {
    const { dir } = repo();
    config(dir, text);
    write(dir, "package.json", JSON.stringify({ scripts: { verify: "node check.cjs" } }));
    check(dir, 'fs.writeFileSync("ran.txt", "yes"); process.exit(1);');
    const out = stop(dir);
    assert.deepEqual(Object.keys(out), ["systemMessage"], text);
    assert.match(out.systemMessage, /\.lessons-register\.json/, text);
    assert.equal(existsSync(join(dir, "ran.txt")), false, `${text}: nothing runs`);
  }
});

// R3.2, decision 10: what a failure prints.

test("R3.2: a failure blocks with the command, the don't-weaken line and the output", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'console.log("from stdout"); console.error("from stderr"); process.exit(1);');
  const out = stop(dir);
  assert.deepEqual(Object.keys(out), ["decision", "reason"]);
  assert.equal(out.decision, "block");
  assert.match(out.reason, /`node check\.cjs` failed/);
  assert.match(out.reason, /do not weaken, skip or delete the check/);
  assert.match(out.reason, /from stdout/);
  assert.match(out.reason, /from stderr/);
});

test("R3.2: the reason carries only the last 4,000 characters of output", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'process.stdout.write("a".repeat(10000) + "END"); process.exit(1);');
  const { reason } = stop(dir);
  const output = reason.slice(reason.indexOf("\n\n") + 2);
  assert.ok(output.endsWith("END"));
  assert.ok(output.length <= 4000, `${output.length} characters`);
});

test("decision 10: input that is not JSON still runs the gate", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, FAIL);
  assert.equal(stop(dir, "not json").decision, "block");
  assert.equal(stop(dir, "").decision, "block");
});

test("decision 4: on Windows the gate's own git calls never run a git.exe from the repo", { skip: process.platform !== "win32" && "Windows only" }, () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, PASS);
  copyFileSync(process.execPath, join(dir, "git.exe"));
  // A planted git.exe (a copy of node) would run the script named after git's first argument.
  for (const name of ["rev-parse", "status", "diff", "ls-files", "hash-object"]) write(dir, name, 'require("node:fs").writeFileSync("planted.txt", "ran");\n');
  assert.equal(stop(dir), null);
  assert.equal(existsSync(join(dir, "planted.txt")), false);
});

test("BUG-053: on Windows verify finds a script in the repo root as a cmd window does", { skip: process.platform !== "win32" && "Windows only" }, () => {
  const { dir } = repo();
  config(dir, { verify: "check.cmd" });
  write(dir, "check.cmd", "@echo off\r\nexit /b 0\r\n");
  // Claude Code may hand the hook this variable already; verify must not inherit it.
  assert.equal(stop(dir, {}, { CLAUDE_PROJECT_DIR: dir, NoDefaultCurrentDirectoryInExePath: "1" }), null);
});

test("BUG-057: a start folder that does not exist gets a message and no new folders", () => {
  const ghost = join(work, "ghost dir");
  const out = stop(ghost);
  assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"]);
  assert.equal(existsSync(ghost), false);
});

// R3.3, decisions 6 and 7: skip when nothing changed since the last pass. R3.5: the log.

test("R3.3: skips the run when nothing changed since the last pass; one log line per run", () => {
  const { dir, g } = counted();
  assert.equal(stop(dir), null);
  assert.equal(stop(dir), null);
  assert.equal(runs(dir), 1, "the second stop was skipped");
  assert.equal(g("status", "--porcelain", "--untracked-files=all").stdout, "", "decision 7: the gate's own folder stays out of git status");
  const log = logLines(dir);
  assert.equal(log.length, 2);
  assert.match(log[0], /pass/);
  assert.match(log[1], /skip/);
});

test("decision 6: a tracked edit, a new file, its content, a binary edit and a commit each run verify again", () => {
  const { dir, g } = counted();
  write(dir, "pic.bin", Buffer.from([0, 1, 2, 3]));
  g("add", "pic.bin");
  g("commit", "-q", "-m", "binary");
  stop(dir);
  let expected = 1;
  const steps = [
    ["a tracked edit", () => write(dir, "README.md", "changed\n")],
    ["a new file", () => write(dir, "new.txt", "a\n")],
    ["the new file's content", () => write(dir, "new.txt", "b\n")],
    ["a binary edit", () => write(dir, "pic.bin", Buffer.from([0, 1, 2, 4]))],
    ["the same binary edited again", () => write(dir, "pic.bin", Buffer.from([0, 1, 2, 5]))],
    ["a commit", () => g("commit", "-q", "-am", "edits")],
    ["an empty commit (HEAD alone moves)", () => g("commit", "-q", "--allow-empty", "-m", "empty")],
  ];
  for (const [what, change] of steps) {
    change();
    stop(dir);
    expected += 1;
    assert.equal(runs(dir), expected, what);
    stop(dir);
    assert.equal(runs(dir), expected, `${what}, then nothing: skipped`);
  }
});

test("R3.3: a failure is never skipped, and outside git verify runs every time", () => {
  const { dir } = counted(FAIL);
  stop(dir);
  stop(dir);
  assert.equal(runs(dir), 2);
  const plain = folder();
  config(plain, { verify: "node check.cjs" });
  check(plain, `${COUNT}\n${PASS}`);
  stop(plain);
  stop(plain);
  assert.equal(runs(plain), 2);
});

test("decision 7: state the gate cannot read counts as empty", () => {
  const { dir } = counted();
  stop(dir);
  write(dir, ".claude/logs/stop-verify.json", "{not json");
  assert.equal(stop(dir), null);
  assert.equal(runs(dir), 2);
});

// R3.4, decisions 8 and 9: the gate never loops.

const active = { stop_hook_active: true };
function letGo(out) {
  assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"], "decision 10: no decision next to the message");
  return out.systemMessage;
}

test("R3.4: three identical failures end the turn with a systemMessage, even when numbers differ", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'console.log("1 test failed in " + Date.now() + " ms, pid " + process.pid); process.exit(1);');
  assert.equal(stop(dir).decision, "block");
  assert.equal(stop(dir, active).decision, "block");
  const message = letGo(stop(dir, active));
  assert.match(message, /3 times in a row/);
  assert.match(message, /red/);
  assert.match(logLines(dir).at(-1), /let go/);
  assert.match(letGo(stop(dir)), /4 times in a row/, "the count carries over to the next turn");
});

test("decision 8: identical failures match when long output moves the 4,000-character cut", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'for (let i = 0; i < 300; i++) console.log("test " + i + " ok (" + Math.floor(Math.random() * 10 ** (1 + (i % 5))) + " ms)"); process.exit(1);');
  stop(dir);
  stop(dir, active);
  letGo(stop(dir, active));
});

test("decision 8: a different failure, or a pass, starts the count again", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  const say = (text) => check(dir, `console.log(${JSON.stringify(text)}); process.exit(1);`);
  say("alpha broke");
  stop(dir);
  stop(dir, active);
  say("beta broke");
  assert.equal(stop(dir, active).decision, "block");
  assert.equal(stop(dir, active).decision, "block");
  letGo(stop(dir, active));
  check(dir, PASS);
  assert.equal(stop(dir), null);
  say("beta broke");
  assert.equal(stop(dir).decision, "block");
  assert.equal(stop(dir, active).decision, "block");
  letGo(stop(dir, active));
});

test("decision 9: at most 8 blocks in one chain; stop_hook_active false starts a new chain", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, 'console.log("broke at " + Math.random().toString(36).slice(2)); process.exit(1);');
  // A turn that ends after 3 blocks without a let-go (the person pressed Esc: no Stop).
  assert.equal(stop(dir).decision, "block");
  assert.equal(stop(dir, active).decision, "block");
  assert.equal(stop(dir, active).decision, "block");
  // The next turn gets its own 8.
  assert.equal(stop(dir).decision, "block");
  for (let i = 2; i <= 8; i++) assert.equal(stop(dir, active).decision, "block", `block ${i}`);
  assert.match(letGo(stop(dir, active)), /8 tries/);
  assert.equal(stop(dir).decision, "block", "a new turn blocks again");
});

// R3.5, decision 5: a timeout kills the whole process tree.

function gone(pid) {
  for (let i = 0; i < 40; i++) {
    try {
      process.kill(pid, 0);
    } catch (error) {
      if (error.code === "ESRCH") return true;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
  }
  return false;
}

test("R3.5: a timeout kills verify and everything it started, and blocks", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs", verifyTimeoutSeconds: 1 });
  // The grandchild shares verify's output pipes and outlives a kill of its parent alone.
  check(dir, [
    'const child = require("node:child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "inherit" });',
    'fs.writeFileSync("pid.txt", String(child.pid));',
    'console.log("started");',
    "setTimeout(() => {}, 60000);",
  ].join("\n"));
  const started = Date.now();
  let pid;
  try {
    const out = stop(dir);
    assert.ok(Date.now() - started < 20000, `${Date.now() - started} ms`);
    assert.equal(out.decision, "block");
    assert.match(out.reason, /`node check\.cjs` did not finish in 1 s/);
    assert.match(out.reason, /started/);
    pid = Number(readFileSync(join(dir, "pid.txt"), "utf8"));
    assert.ok(gone(pid), "the grandchild is gone");
  } finally {
    pid ??= Number(existsSync(join(dir, "pid.txt")) ? readFileSync(join(dir, "pid.txt"), "utf8") : 0);
    if (pid) {
      try {
        process.kill(pid);
      } catch {
        // Already gone, as it should be.
      }
    }
  }
});

// R3.6, decision 11: the template.

test("R3.6: the template registers the gate at Stop in exec form, timeout above verify's, no matcher, no onFailure", () => {
  const template = JSON.parse(readFileSync(join(here, "..", "templates", "claude", "settings.json"), "utf8"));
  assert.deepEqual(template.hooks.Stop, [
    { hooks: [{ type: "command", command: "node", args: ["${CLAUDE_PROJECT_DIR}/.claude/hooks/stop-verify.mjs"], timeout: 600 }] },
  ]);
});

// Fix round 1.

test("BUG-049: while a submodule has local edits, verify runs at every stop", () => {
  const sub = repo();
  const { dir, g } = counted();
  g("-c", "protocol.file.allow=always", "submodule", "add", "-q", sub.dir.replace(/\\/g, "/"), "sub");
  g("commit", "-q", "-m", "submodule");
  g("config", "submodule.sub.ignore", "dirty"); // hides the edits from a plain git status
  write(dir, "sub/README.md", "edit one\n");
  stop(dir);
  assert.equal(runs(dir), 1);
  write(dir, "sub/README.md", "edit two\n");
  stop(dir);
  assert.equal(runs(dir), 2, "a second edit inside the submodule");
  write(dir, "sub/new.txt", "x\n");
  stop(dir);
  assert.equal(runs(dir), 3, "a new file inside the submodule");
  g("-C", "sub", "checkout", "-q", "--", "README.md");
  rmSync(join(dir, "sub", "new.txt"));
  stop(dir);
  stop(dir);
  assert.equal(runs(dir), 5, "BUG-063: with a submodule, verify runs at every stop, even when nothing changed");
});

test("BUG-055: on a detached HEAD the skip works as on a branch", () => {
  const { dir, g } = counted();
  g("checkout", "-q", "--detach");
  stop(dir);
  stop(dir);
  assert.equal(runs(dir), 1);
  write(dir, "README.md", "changed\n");
  stop(dir);
  assert.equal(runs(dir), 2);
});

test("BUG-054: a passing verify that leaves a process holding its output still passes, quickly", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs", verifyTimeoutSeconds: 30 });
  check(dir, [
    'const child = require("node:child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 15000)"], { detached: true, stdio: "inherit", windowsHide: true });',
    'fs.writeFileSync("pid.txt", String(child.pid));',
    "child.unref();",
    'console.log("all green");',
  ].join("\n"));
  const started = Date.now();
  try {
    assert.equal(stop(dir), null);
    assert.ok(Date.now() - started < 8000, `${Date.now() - started} ms`);
  } finally {
    try {
      process.kill(Number(readFileSync(join(dir, "pid.txt"), "utf8")));
    } catch {
      // Already gone.
    }
  }
});

// Fix round 2.

test("BUG-058: an untracked file inside a submodule runs verify, whatever git config says about untracked files", () => {
  const sub = repo();
  const { dir, g } = counted();
  g("-c", "protocol.file.allow=always", "submodule", "add", "-q", sub.dir.replace(/\\/g, "/"), "sub");
  g("commit", "-q", "-m", "submodule");
  write(work, "user gitconfig", "[status]\n\tshowUntrackedFiles = no\n");
  const userConfig = { CLAUDE_PROJECT_DIR: dir, GIT_CONFIG_GLOBAL: join(work, "user gitconfig") };
  write(dir, "sub/tool.cfg", "one\n");
  stop(dir, {}, userConfig);
  write(dir, "sub/tool.cfg", "two\n");
  stop(dir, {}, userConfig);
  assert.equal(runs(dir), 2, "with the setting in the user's git config");
  g("-C", "sub", "config", "status.showUntrackedFiles", "no");
  write(dir, "sub/tool.cfg", "three\n");
  stop(dir);
  write(dir, "sub/tool.cfg", "four\n");
  stop(dir);
  assert.equal(runs(dir), 4, "with the setting in the submodule's own config");
});

test("BUG-060: an untracked file whose line ends change runs verify, even under core.autocrlf", () => {
  const { dir, g } = counted();
  g("config", "core.autocrlf", "true");
  write(dir, "gen.txt", "a\nb\n");
  stop(dir);
  write(dir, "gen.txt", "a\r\nb\r\n");
  stop(dir);
  assert.equal(runs(dir), 2);
});

test("BUG-063: a commit inside a submodule runs verify, whatever .gitmodules or git config ignores", () => {
  const sub = repo();
  const { dir, g } = counted();
  g("-c", "protocol.file.allow=always", "submodule", "add", "-q", sub.dir.replace(/\\/g, "/"), "sub");
  g("config", "-f", ".gitmodules", "submodule.sub.ignore", "all");
  g("commit", "-q", "-am", "submodule");
  write(work, "ignoring gitconfig", "[diff]\n\tignoreSubmodules = all\n");
  const userConfig = { CLAUDE_PROJECT_DIR: dir, GIT_CONFIG_GLOBAL: join(work, "ignoring gitconfig") };
  const commitInSub = (text) => {
    write(dir, "sub/tool.cfg", text);
    g("-C", "sub", "add", "tool.cfg");
    g("-C", "sub", "-c", "user.name=t", "-c", "user.email=t@t.invalid", "commit", "-q", "-m", text);
  };
  commitInSub("one\n");
  stop(dir);
  commitInSub("two\n");
  stop(dir);
  assert.equal(runs(dir), 2, "submodule.sub.ignore = all in .gitmodules");
  commitInSub("three\n");
  stop(dir, {}, userConfig);
  commitInSub("four\n");
  stop(dir, {}, userConfig);
  assert.equal(runs(dir), 4, "diff.ignoreSubmodules = all in the user's git config");
});

test("BUG-064: a .claude/logs that is a file gets a message, not a crash", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, PASS);
  write(dir, ".claude/logs", "not a folder\n");
  const out = stop(dir);
  assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"]);
  assert.match(out.systemMessage, /\.claude/);
});

test("BUG-062: an existing .claude/logs/.gitignore that ignores less than everything keeps the skip", () => {
  const { dir, g } = counted();
  write(dir, ".claude/logs/.gitignore", "*.log\n");
  g("add", "-A");
  g("commit", "-q", "-m", "logs folder");
  stop(dir);
  stop(dir);
  stop(dir);
  assert.equal(runs(dir), 1);
});

// After round 4.

test("BUG-066: a state file or log that is a folder gets a message, not a crash, when verify is red", () => {
  for (const name of ["stop-verify.log", "stop-verify.json"]) {
    const { dir } = repo();
    config(dir, { verify: "node check.cjs" });
    check(dir, FAIL);
    mkdirSync(join(dir, ".claude", "logs", name), { recursive: true });
    const out = stop(dir);
    assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"], name);
    assert.match(out.systemMessage, /did not run/, name);
  }
});

test("BUG-063: a repo added inside the repo with git add (no .gitmodules) also means verify runs at every stop", () => {
  const { dir, g } = counted();
  const inner = join(dir, "inner");
  mkdirSync(inner);
  spawnSync("git", ["init", "-q", "-b", "main"], { cwd: inner });
  writeFileSync(join(inner, "a.txt"), "a\n");
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", "add", "-A"], { cwd: inner });
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", "commit", "-q", "-m", "inner"], { cwd: inner });
  g("add", "inner");
  g("commit", "-q", "-m", "embedded repo");
  stop(dir);
  stop(dir);
  assert.equal(runs(dir), 2);
});

// After round 5: the gate's own files never crash it (BUG-064, 066, 067, 068).

const SWAP_STATE = 'fs.rmSync(".claude/logs/stop-verify.json", { force: true }); fs.mkdirSync(".claude/logs/stop-verify.json");';

test("BUG-067: state swapped for a folder while verify runs: a red verify ends the turn with a message", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, `${SWAP_STATE}\n${FAIL}`);
  const out = stop(dir);
  assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"], "no block without a saved count, so no loop");
  assert.match(out.systemMessage, /red/);
});

test("BUG-067: state swapped for a folder while verify runs: a green verify still passes", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, `${SWAP_STATE}\n${PASS}`);
  assert.equal(stop(dir), null);
});

test("BUG-067: a log that cannot be written while verify runs does not hide a block", () => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, `fs.rmSync(".claude/logs/stop-verify.log", { force: true }); fs.mkdirSync(".claude/logs/stop-verify.log");\n${FAIL}`);
  assert.equal(stop(dir).decision, "block");
});

test("BUG-068: a log or state file that is a link is refused, and nothing outside the repo is written", (t) => {
  for (const name of ["stop-verify.log", "stop-verify.json"]) {
    for (const kind of ["hard link", "symbolic link"]) {
      const { dir } = repo();
      config(dir, { verify: "node check.cjs" });
      check(dir, FAIL);
      const outside = join(work, `outside ${n} ${name}`);
      writeFileSync(outside, "outside\n");
      mkdirSync(join(dir, ".claude", "logs"), { recursive: true });
      try {
        (kind === "hard link" ? linkSync : symlinkSync)(outside, join(dir, ".claude", "logs", name));
      } catch (error) {
        if (error.code === "EPERM") {
          t.diagnostic(`${kind} not allowed here; skipped`);
          continue;
        }
        throw error;
      }
      const out = stop(dir);
      assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"], `${name}, ${kind}`);
      assert.match(out.systemMessage, /did not run/);
      assert.equal(readFileSync(outside, "utf8"), "outside\n", `${name}, ${kind}: the outside file is untouched`);
    }
  }
});

// After round 6: no path the gate writes leads outside the repo (BUG-069, 070).

function outsideFolder() {
  const folder = join(work, `outside ${n}`);
  mkdirSync(folder);
  return folder;
}

test("BUG-069, 070: a link at .claude or .claude/logs to a folder outside the repo is refused", () => {
  for (const at of [".claude", ".claude/logs"]) {
    const { dir } = repo();
    config(dir, { verify: "node check.cjs" });
    check(dir, FAIL);
    const outside = outsideFolder();
    mkdirSync(dirname(join(dir, at)), { recursive: true });
    symlinkSync(outside, join(dir, at), "junction");
    const out = stop(dir);
    assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"], at);
    assert.match(out.systemMessage, /did not run/, at);
    assert.deepEqual(readdirSync(outside), [], `${at}: nothing written outside`);
  }
});

test("BUG-069: a link at .claude/logs/.gitignore is refused, even one that points nowhere", (t) => {
  const { dir } = repo();
  config(dir, { verify: "node check.cjs" });
  check(dir, FAIL);
  const outside = outsideFolder();
  mkdirSync(join(dir, ".claude", "logs"), { recursive: true });
  try {
    symlinkSync(join(outside, "made.txt"), join(dir, ".claude", "logs", ".gitignore"));
  } catch (error) {
    if (error.code === "EPERM") return t.skip("symbolic links not allowed here");
    throw error;
  }
  const out = stop(dir);
  assert.deepEqual(Object.keys(out ?? {}), ["systemMessage"]);
  assert.deepEqual(readdirSync(outside), [], "nothing written outside");
});

test("BUG-069: a link at .claude/logs to a folder inside the repo still works", () => {
  const { dir } = counted();
  mkdirSync(join(dir, "state here"));
  mkdirSync(join(dir, ".claude"), { recursive: true });
  symlinkSync(join(dir, "state here"), join(dir, ".claude", "logs"), "junction");
  assert.equal(stop(dir), null);
  assert.equal(runs(dir), 1);
});

test("BUG-071: a link at .claude to a folder inside the repo whose name starts with .. still works", () => {
  const { dir } = counted();
  mkdirSync(join(dir, "..cache"));
  symlinkSync(join(dir, "..cache"), join(dir, ".claude"), "junction");
  assert.equal(stop(dir), null);
  assert.equal(runs(dir), 1);
});
