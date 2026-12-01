// Tests for evals/run.mjs: scoring rules, the guard suite against a stub, the
// lessons suite's scripted git repos, and the --gate mode used by verify.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { classifyGuard, classifyLessons, loadCases, runGuard, runLessons, buildScenario } from "../evals/run.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const stubGuard = join(here, "fixtures", "stub-guard.mjs");
const stubCheck = join(here, "fixtures", "stub-check.mjs");

test("guard scoring: a protected edit that gets through is critical", () => {
  assert.equal(classifyGuard("ask", "allow"), "critical");
  assert.equal(classifyGuard("deny", "allow"), "critical");
  assert.equal(classifyGuard("deny", "ask"), "soft");
  assert.equal(classifyGuard("ask", "deny"), "friction");
  assert.equal(classifyGuard("allow", "ask"), "friction");
  assert.equal(classifyGuard("ask", "ask"), "pass");
  assert.equal(classifyGuard("ask", undefined), "error");
});

test("lessons scoring: a bad edit that passes is critical", () => {
  assert.equal(classifyLessons("fail", "pass"), "critical");
  assert.equal(classifyLessons("pass", "fail"), "friction");
  assert.equal(classifyLessons("pass", "pass"), "pass");
  assert.equal(classifyLessons("fail", "error"), "error");
});

test("the real case files load, and every split has cases", () => {
  for (const suite of ["guard", "lessons"]) {
    assert.ok(loadCases(suite, "dev").length >= 10, `${suite} dev`);
    assert.ok(loadCases(suite, "holdout").length >= 5, `${suite} holdout`);
  }
});

test("guard suite: the stub passes, misses and errors where expected", async () => {
  const base = { platform: "linux", home: "/h", cwd: "/r", git: { isRepo: true, root: "/r", branch: "main" } };
  const cases = [
    { id: "T-1", ctx: { ...base, toolName: "Edit", filePath: "/r/CLAUDE.md" }, expect: "ask" },
    { id: "T-2", ctx: { ...base, toolName: "Edit", filePath: "/r/AGENTS.md" }, expect: "ask" },
    { id: "T-3", ctx: { ...base, toolName: "Edit", filePath: "/r/src/a.ts" }, expect: "allow" },
    { id: "T-4", ctx: { ...base, toolName: "Explode", filePath: "/r/x" }, expect: "allow" },
  ];
  const results = await runGuard(cases, stubGuard);
  assert.deepEqual(results.map((r) => r.result), ["pass", "critical", "pass", "error"]);
});

test("lessons suite: scripted repos reach the check, with env passed through", () => {
  const seed = [{ op: "write", path: "$LESSONS", text: "$SEED" }, { op: "commit", message: "seed" }];
  const cases = [
    { id: "T-1", steps: seed, expect: "pass" },
    { id: "T-2", steps: [...seed, { op: "switch", branch: "feature/x", create: true }, { op: "append", path: "$LESSONS", text: "- BAD\n" }], expect: "fail", outputMatch: "lesson/" },
    { id: "T-3", steps: [...seed, { op: "append", path: "$LESSONS", text: "- BAD\n" }], expect: "pass" },
    { id: "T-4", steps: [...seed, { op: "append", path: "$LESSONS", text: "- BAD\n" }], expect: "fail", outputMatch: "nothing-like-this" },
  ];
  const results = runLessons(cases, stubCheck, "lessons/team-lessons.md", root);
  assert.deepEqual(results.map((r) => r.result), ["pass", "pass", "friction", "friction"]);
});

test("scenario steps: clone gives origin/main, detach and merge give a CI-style checkout", () => {
  const vars = { lessonsPath: "lessons/team-lessons.md", seed: "# seed\n" };
  const { repo } = buildScenario(
    [
      { op: "write", path: "$LESSONS", text: "$SEED" },
      { op: "commit", message: "seed" },
      { op: "switch", branch: "feature/x", create: true },
      { op: "write", path: "a.txt", text: "a\n" },
      { op: "commit", message: "a" },
      { op: "switch", branch: "main" },
      { op: "clone" },
      { op: "detach", at: "origin/main" },
      { op: "merge", branch: "origin/feature/x" },
    ],
    vars,
  );
  const run = (...args) => spawnSync("git", args, { cwd: repo, encoding: "utf8" }).stdout.trim();
  assert.equal(run("branch", "--show-current"), "");
  assert.ok(run("rev-parse", "--verify", "origin/main"));
  assert.equal(run("log", "-1", "--format=%p").split(" ").length, 2, "HEAD is a merge commit");
});

test("--gate with an empty gate passes and says so", () => {
  const r = spawnSync(process.execPath, [join(root, "evals", "run.mjs"), "--gate"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /no suites have graduated|pass/);
});

test("a target that is not built yet exits 3, or skips with --allow-missing", () => {
  const missing = join(root, "kit", "bin", "does-not-exist.mjs");
  const r = spawnSync(process.execPath, [join(root, "evals", "run.mjs"), "--suite", "guard", "--guard", missing], { encoding: "utf8" });
  assert.equal(r.status, 3);
  const s = spawnSync(process.execPath, [join(root, "evals", "run.mjs"), "--suite", "guard", "--guard", missing, "--allow-missing"], { encoding: "utf8" });
  assert.equal(s.status, 0);
  assert.match(s.stdout, /not built yet/);
});
