// Tests for the two dev-only hooks in scripts/dev/: the PreToolUse harness
// guard and the Stop gate. Each test builds its own temp repo.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { decideDev, relativeTo } from "../scripts/dev/protect-harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const protect = join(here, "..", "scripts", "dev", "protect-harness.mjs");
const gate = join(here, "..", "scripts", "dev", "stop-gate.mjs");
const work = mkdtempSync(join(tmpdir(), "dev-hooks-"));
after(() => rmSync(work, { recursive: true, force: true }));

let n = 0;
function repo(branch = "main") {
  n += 1;
  const dir = join(work, `r${n}`);
  mkdirSync(dir);
  const g = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", ...a], { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  writeFileSync(join(dir, "README.md"), "x\n");
  g("add", "-A");
  g("commit", "-q", "-m", "init");
  if (branch !== "main") g("switch", "-q", "-c", branch);
  return { dir, g };
}

function hook(script, dir, input) {
  return spawnSync(process.execPath, [script], {
    input: typeof input === "string" ? input : JSON.stringify(input),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
  });
}

test("relativeTo folds case and separators on Windows only", () => {
  assert.equal(relativeTo("C:\\Users\\dev\\repo", "C:\\Users\\dev\\repo\\Lessons\\Team-Lessons.md", "win32"), "lessons/team-lessons.md");
  assert.equal(relativeTo("C:\\Users\\dev\\repo", "C:/Users/dev/repo/evals/guard/holdout.jsonl", "win32"), "evals/guard/holdout.jsonl");
  assert.equal(relativeTo("/home/dev/repo", "/home/dev/repo/Lessons/team-lessons.md", "linux"), "Lessons/team-lessons.md");
  assert.equal(relativeTo("/home/dev/repo", "/home/dev/other/CLAUDE.md", "linux"), null);
});

test("decideDev: holdout is sealed; the rest is not its business", () => {
  assert.ok(decideDev("evals/guard/holdout.jsonl"));
  assert.equal(decideDev("evals/guard/dev.jsonl"), null);
  assert.equal(decideDev("lessons/team-lessons.md"), null, "the lessons rule is the kit guard's (AC-02.9)");
  assert.equal(decideDev("CLAUDE.md"), null, "CLAUDE.md is an ask permission rule, not this hook");
  assert.equal(decideDev(null), null);
});

test("protect-harness hook: denies a holdout edit and leaves the register to the kit guard", () => {
  const { dir } = repo("main");
  const denied = hook(protect, dir, { tool_name: "Edit", tool_input: { file_path: join(dir, "evals", "guard", "holdout.jsonl") } });
  assert.equal(denied.status, 0);
  assert.equal(JSON.parse(denied.stdout).hookSpecificOutput.permissionDecision, "deny");
  const lessons = hook(protect, dir, { tool_name: "Edit", tool_input: { file_path: join(dir, "lessons", "team-lessons.md") } });
  assert.equal(lessons.stdout, "");
});

test("AC-02.9: this repo's settings run the kit guard on the edit tools", () => {
  const settings = JSON.parse(readFileSync(join(here, "..", ".claude", "settings.json"), "utf8"));
  const entries = settings.hooks.PreToolUse.filter((entry) => entry.matcher === "Edit|Write|NotebookEdit");
  const commands = entries.flatMap((entry) => entry.hooks).map((h) => [h.command, ...(h.args ?? [])].join(" "));
  assert.ok(commands.includes("node ${CLAUDE_PROJECT_DIR}/kit/bin/guard-instructions.mjs"), commands.join("\n"));
  assert.ok(commands.includes("node ${CLAUDE_PROJECT_DIR}/scripts/dev/protect-harness.mjs"), commands.join("\n"));
});

test("protect-harness hook: bad input gives no decision and exit 0", () => {
  const { dir } = repo();
  const r = hook(protect, dir, "not json");
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /no decision/);
});

test("stop gate: passes, blocks with the output, then lets go after 3 identical failures", () => {
  const { dir, g } = repo();
  mkdirSync(join(dir, ".claude"));
  writeFileSync(join(dir, ".gitignore"), ".claude/logs/\n");
  writeFileSync(join(dir, ".claude", "verify"), "# timeout: 60\nnode -e \"process.exit(0)\"\n");
  g("add", "-A");
  g("commit", "-q", "-m", "verify");
  assert.equal(hook(gate, dir, {}).stdout, "", "green verify lets the turn end");

  writeFileSync(join(dir, ".claude", "verify"), "node -e \"console.log('3 tests failed'); process.exit(1)\"\n");
  const first = JSON.parse(hook(gate, dir, {}).stdout);
  assert.equal(first.decision, "block");
  assert.match(first.reason, /3 tests failed/);
  assert.equal(JSON.parse(hook(gate, dir, { stop_hook_active: true }).stdout).decision, "block");
  const third = JSON.parse(hook(gate, dir, { stop_hook_active: true }).stdout);
  assert.equal(third.decision, undefined);
  assert.match(third.systemMessage, /3 times in a row/);
  assert.match(readFileSync(join(dir, ".claude", "logs", "stop-gate.log"), "utf8"), /fail 3\/3/);
});

test("stop gate: skips the run when nothing changed since the last pass", () => {
  const { dir, g } = repo();
  mkdirSync(join(dir, ".claude"));
  writeFileSync(join(dir, ".gitignore"), ".claude/logs/\ncount.txt\n");
  const counter = "node -e \"const f='count.txt';const fs=require('fs');fs.writeFileSync(f,String(Number(fs.existsSync(f)?fs.readFileSync(f,'utf8'):0)+1))\"";
  writeFileSync(join(dir, ".claude", "verify"), `${counter}\n`);
  g("add", "-A");
  g("commit", "-q", "-m", "verify");
  hook(gate, dir, {});
  hook(gate, dir, {});
  assert.equal(readFileSync(join(dir, "count.txt"), "utf8"), "1", "second stop was skipped");
  writeFileSync(join(dir, "README.md"), "changed\n");
  hook(gate, dir, {});
  assert.equal(readFileSync(join(dir, "count.txt"), "utf8"), "2", "a change makes it run again");
});

test("stop gate: no .claude/verify means nothing to run", () => {
  const { dir } = repo();
  const r = hook(gate, dir, {});
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "");
});
