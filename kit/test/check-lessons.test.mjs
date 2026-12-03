import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const CHECK = join(here, "..", "bin", "check-lessons.mjs");
const LESSONS = "lessons/team-lessons.md";
const HEADER = "# Team lessons\n\nFormat: one line per lesson, `- <rule>. Source: <link>.`\nCap: 40 lessons.\n\n";
const lesson = (n) => `- Rule number ${n}. Source: https://example.com/runs/${n}.\n`;
const lessons = (count) => Array.from({ length: count }, (_, i) => lesson(i + 1)).join("");
const ON_LESSON_BRANCH = { GITHUB_HEAD_REF: "lesson/test" };

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "check lessons "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function write(dir, rel, text) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
}

function check(dir, env = {}, args = [dir]) {
  const set = new Set(Object.keys(env).map((key) => key.toUpperCase()));
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GITHUB_") && !set.has(key.toUpperCase())));
  const r = spawnSync(process.execPath, [CHECK, ...args], { cwd: dir, encoding: "utf8", env: { ...clean, ...env } });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, lines: `${r.stdout}${r.stderr}`.trim().split(/\r?\n/) };
}

function checkRegister(t, text) {
  const dir = tempDir(t);
  write(dir, LESSONS, text);
  return check(dir, ON_LESSON_BRANCH);
}

const reportedLines = (r, path = LESSONS) =>
  r.lines.filter((l) => l.startsWith(`${path}:`) && /^\S+:\d+: /.test(l)).map((l) => Number(l.slice(path.length + 1).split(":")[0]));

// R1.1, R1.3

test("a URL, a commit hash and a path:line are sources a teammate can open", (t) => {
  const r = checkRegister(
    t,
    HEADER +
      "- A. Source: https://github.com/o/r/pull/4.\n" +
      "- B. Source: Grok bake-off pilot, commit 20689e1.\n" +
      "- C. Source: 0123456789abcdef0123456789abcdef01234567.\n" +
      "- D. Source: components/FilterBar.tsx:17, pilot run, 2026-10-27.\n" +
      "* E. Source: http://example.com/x.\n",
  );
  assert.equal(r.code, 0, r.out);
});

test("each lesson without an openable source is one problem, as path:line: message", (t) => {
  const r = checkRegister(
    t,
    HEADER +
      "- Always be careful. Source: none-really.\n" +
      "- Always be careful.\n" +
      "- Empty. Source:\n" +
      "- Six hex characters are not a hash. Source: abc123.\n" +
      "- A time is not a path:line. Source: standup, 2026-10-27 10:30.\n" +
      "- A link before the label does not count, see https://example.com. Source: memory.\n" +
      "- A bare scheme. Source: https://\n" +
      "* Star bullets are lessons. Source: none.\n" +
      "  - Indented bullets are lessons. Source: none.\n",
  );
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reportedLines(r), [6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.equal(r.lines.length, 9, r.out);
});

test("the source message says what counts as a source", (t) => {
  const r = checkRegister(t, `${HEADER}- Always be careful. Source: none-really.\n`);
  assert.equal(r.code, 1);
  assert.match(r.out, /source/i);
  assert.match(r.out, /URL/);
  assert.match(r.out, /commit hash/);
  assert.match(r.out, /path:line/);
});

test("header text is not a lesson", (t) => {
  const r = checkRegister(t, `${HEADER}Lessons below - one per line - each with a source.\n\n${lesson(1)}`);
  assert.equal(r.code, 0, r.out);
});

test("a CRLF lessons file is read line by line", (t) => {
  const good = checkRegister(t, `${HEADER}${lessons(3)}`.replaceAll("\n", "\r\n"));
  assert.equal(good.code, 0, good.out);
  const bad = checkRegister(t, `${HEADER}${lesson(1)}- Always be careful.\n${lesson(3)}`.replaceAll("\n", "\r\n"));
  assert.equal(bad.code, 1, bad.out);
  assert.deepEqual(reportedLines(bad), [7]);
});

test("AC-01.4: the original demo's five seed lessons pass the source rule unchanged", (t) => {
  const seed = readFileSync(join(here, "fixtures", "seed-lessons-original.md"), "utf8");
  assert.equal(seed.split(/\r?\n/).filter((l) => l.startsWith("- ")).length, 5);
  const r = checkRegister(t, seed);
  assert.equal(r.code, 0, r.out);
});

// R1.4

test("40 lessons pass", (t) => {
  const r = checkRegister(t, HEADER + lessons(40));
  assert.equal(r.code, 0, r.out);
});

test("41 lessons fail, and the message says to merge lessons or turn them into checks", (t) => {
  const r = checkRegister(t, HEADER + lessons(41));
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.match(r.lines[0], new RegExp(`^${LESSONS}: 41 lessons`));
  assert.match(r.out, /40/);
  assert.match(r.out, /merge/i);
  assert.match(r.out, /checks/);
});

// R1.1

test("the root defaults to the working folder", (t) => {
  const dir = tempDir(t);
  write(dir, LESSONS, `${HEADER}- Always be careful.\n`);
  const r = check(dir, ON_LESSON_BRANCH, []);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reportedLines(r), [6]);
});

test("no register and no git history: nothing to check", (t) => {
  const r = check(tempDir(t));
  assert.equal(r.code, 0, r.out);
});

test("a register path that cannot be read is one problem line, not a crash", (t) => {
  const dir = tempDir(t);
  mkdirSync(join(dir, LESSONS), { recursive: true });
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.match(r.lines[0], new RegExp(`^${LESSONS}: cannot read it`));
});

// R1.2

test("lessonsPath in .lessons-register.json moves the register", (t) => {
  const dir = tempDir(t);
  write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: "docs/lessons.md" }));
  write(dir, "docs/lessons.md", `${HEADER}- Always be careful.\n`);
  write(dir, LESSONS, `${HEADER}- Not the register any more.\n`);
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reportedLines(r, "docs/lessons.md"), [6]);
  assert.equal(r.lines.length, 1, r.out);
});

test("a config saved with a byte order mark still parses", (t) => {
  const dir = tempDir(t);
  write(dir, ".lessons-register.json", `﻿${JSON.stringify({ lessonsPath: "docs/lessons.md" })}`);
  write(dir, "docs/lessons.md", HEADER + lesson(1));
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 0, r.out);
});

test("a config that cannot be parsed fails with a clear message", (t) => {
  const dir = tempDir(t);
  write(dir, ".lessons-register.json", "{ lessonsPath: ");
  write(dir, LESSONS, HEADER + lesson(1));
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 1, r.out);
  assert.match(r.lines[0], /^\.lessons-register\.json: /);
});

test("a config with the wrong types fails with a clear message", (t) => {
  for (const config of [{ lessonsPath: 3 }, { copies: "a.md" }, { copies: [1] }, { baseBranch: "" }, []]) {
    const dir = tempDir(t);
    write(dir, ".lessons-register.json", JSON.stringify(config));
    write(dir, LESSONS, HEADER + lesson(1));
    const r = check(dir, ON_LESSON_BRANCH);
    assert.equal(r.code, 1, `${JSON.stringify(config)}: ${r.out}`);
    assert.match(r.lines[0], /^\.lessons-register\.json: /);
  }
});

// R1.5–R1.7: the branch rule, in temp git repos whose paths have a space.

function git(cwd, ...args) {
  const r = spawnSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

function commit(dir) {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "--allow-empty", "-m", "step");
}

function repo(t, { base = "main", files = { [LESSONS]: HEADER + lesson(1) } } = {}) {
  const dir = join(tempDir(t), "my repo");
  mkdirSync(dir);
  git(dir, "init", "-q", "-b", base);
  for (const [rel, text] of Object.entries(files)) write(dir, rel, text);
  commit(dir);
  return dir;
}

function clone(dir) {
  const copy = join(dirname(dir), "my clone");
  git(dirname(dir), "clone", "-q", "--no-local", dir, copy);
  return copy;
}

const addLesson = (dir, rel = LESSONS) => appendFileSync(join(dir, rel), lesson(2));

function assertBranchProblem(r, path, where) {
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.ok(r.lines[0].startsWith(`${path}: `), r.out);
  assert.ok(r.lines[0].includes(where), r.out);
  assert.match(r.out, /lesson\/\*/);
  assert.match(r.out, /propose-lesson/);
}

test("an uncommitted lesson edit on a feature branch fails", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
});

test("a committed lesson edit on a feature branch fails (the review gap)", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  commit(dir);
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
});

test("a lesson edit on a lesson/* branch passes, committed or not", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(dir);
  assert.equal(check(dir).code, 0);
  commit(dir);
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("the base branch passes after a lesson branch is merged", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(dir);
  commit(dir);
  git(dir, "switch", "-q", "main");
  git(dir, "merge", "-q", "--no-ff", "--no-edit", "lesson/run-tests");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("an uncommitted lesson edit on the base branch fails", (t) => {
  const dir = repo(t);
  addLesson(dir);
  assertBranchProblem(check(dir), LESSONS, '"main"');
});

test("only a branch name that starts with lesson/ counts", (t) => {
  for (const branch of ["lessons/typo", "Lesson/upper", "feature/lesson/x"]) {
    const dir = repo(t);
    git(dir, "switch", "-q", "-c", branch);
    addLesson(dir);
    commit(dir);
    assertBranchProblem(check(dir), LESSONS, `"${branch}"`);
  }
});

test("a detached HEAD is not a lesson branch", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(dir);
  commit(dir);
  git(dir, "checkout", "-q", "--detach");
  assertBranchProblem(check(dir), LESSONS, "detached HEAD");
});

test("a new register that is not tracked yet counts as a change", (t) => {
  const dir = repo(t, { files: { "README.md": "# App\n" } });
  git(dir, "switch", "-q", "-c", "feature/login");
  write(dir, LESSONS, HEADER + lesson(1));
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
});

test("deleting the register counts as a change", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/cleanup");
  unlinkSync(join(dir, LESSONS));
  commit(dir);
  assertBranchProblem(check(dir), LESSONS, '"feature/cleanup"');
});

test("feature work that does not touch the register passes", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/readme");
  write(dir, "README.md", "# App\n");
  commit(dir);
  write(dir, "notes.md", "draft\n");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("a repo with no register at all passes", (t) => {
  const dir = repo(t, { files: { "README.md": "# App\n" } });
  git(dir, "switch", "-q", "-c", "feature/readme");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("a configured copy changes only on a lesson/* branch", (t) => {
  const copy = ".cursor/rules/team lessons.mdc";
  const files = { [LESSONS]: HEADER + lesson(1), [copy]: HEADER + lesson(1), ".lessons-register.json": JSON.stringify({ copies: [copy] }) };
  const feature = repo(t, { files });
  git(feature, "switch", "-q", "-c", "feature/login");
  addLesson(feature, copy);
  commit(feature);
  // R5.2: the edited copy no longer matches the register, so that is reported too.
  const off = check(feature);
  assert.equal(off.code, 1, off.out);
  assert.equal(off.lines.length, 2, off.out);
  assert.ok(off.lines.some((l) => l.startsWith(`${copy}: changed on branch "feature/login"`)), off.out);
  assert.ok(off.lines.some((l) => l.startsWith(`${copy}: does not match ${LESSONS}`)), off.out);

  // The approved path changes the register and its copy together (R5.2).
  const approved = repo(t, { files });
  git(approved, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(approved);
  addLesson(approved, copy);
  const r = check(approved);
  assert.equal(r.code, 0, r.out);
});

function ciCheckout(t, branch) {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", branch);
  addLesson(dir);
  commit(dir);
  git(dir, "switch", "-q", "main");
  const ci = clone(dir);
  git(ci, "checkout", "-q", "--detach", "origin/main");
  git(ci, "merge", "-q", "--no-ff", "--no-edit", `origin/${branch}`);
  return check(ci, { GITHUB_ACTIONS: "true", GITHUB_HEAD_REF: branch, GITHUB_BASE_REF: "main" });
}

test("CI: the branch name comes from GITHUB_HEAD_REF on a detached merge commit", (t) => {
  assertBranchProblem(ciCheckout(t, "feature/login"), LESSONS, '"feature/login"');
  const r = ciCheckout(t, "lesson/run-tests");
  assert.equal(r.code, 0, r.out);
});

test("CI: GITHUB_BASE_REF picks origin/<base>, not the local branch", (t) => {
  const dir = clone(repo(t));
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  commit(dir);
  git(dir, "switch", "-q", "main");
  git(dir, "merge", "-q", "--ff-only", "feature/login");
  git(dir, "switch", "-q", "feature/login");
  assert.equal(check(dir).code, 0, "local main already has the edit, so the local diff is empty");
  assertBranchProblem(check(dir, { GITHUB_HEAD_REF: "feature/login", GITHUB_BASE_REF: "main" }), LESSONS, '"feature/login"');
});

test("empty GITHUB_HEAD_REF and GITHUB_BASE_REF count as unset", (t) => {
  const empty = { GITHUB_HEAD_REF: "", GITHUB_BASE_REF: "" };
  const approved = repo(t);
  git(approved, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(approved);
  assert.equal(check(approved, empty).code, 0);
  const feature = repo(t);
  git(feature, "switch", "-q", "-c", "feature/login");
  addLesson(feature);
  assertBranchProblem(check(feature, empty), LESSONS, '"feature/login"');
});

test("with no local base branch, origin/<base> is the base", (t) => {
  const dir = clone(repo(t));
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  commit(dir);
  git(dir, "branch", "-q", "-D", "main");
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
});

test("baseBranch in the config names the base branch", (t) => {
  const files = { [LESSONS]: HEADER + lesson(1), ".lessons-register.json": JSON.stringify({ baseBranch: "trunk" }) };
  const dir = repo(t, { base: "trunk", files });
  assert.equal(check(dir).code, 0);
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
  git(dir, "switch", "-q", "-c", "lesson/run-tests");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

// R1.6: no base found fails closed (docs/decisions/0003-lesson-check-no-base.md).

test("no base branch found: fail closed, name the bases tried and how to fix it", (t) => {
  const dir = repo(t, { base: "trunk" });
  git(dir, "switch", "-q", "-c", "feature/readme");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.ok(r.lines[0].startsWith(`${LESSONS}: `), r.out);
  assert.match(r.out, /no base branch/);
  assert.match(r.out, /main, origin\/main/);
  assert.match(r.out, /fetch-depth: 0/);
  assert.match(r.out, /baseBranch/);
  assert.match(check(dir, { GITHUB_BASE_REF: "develop" }).out, /origin\/develop, main, origin\/main/);
});

test("a lesson/* branch needs no base", (t) => {
  const dir = repo(t, { base: "trunk" });
  git(dir, "switch", "-q", "-c", "lesson/run-tests");
  addLesson(dir);
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("a register with no git history fails closed and says what to do", (t) => {
  const plain = tempDir(t);
  write(plain, LESSONS, HEADER + lesson(1));
  const unborn = join(tempDir(t), "my repo");
  mkdirSync(unborn);
  git(unborn, "init", "-q", "-b", "main");
  write(unborn, LESSONS, HEADER + lesson(1));
  for (const dir of [plain, unborn]) {
    const r = check(dir);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.match(r.out, /found no commit/);
    assert.match(r.out, /Run the check in a git repository, on a branch that has at least one commit/);
  }
});

test("a repo with no commit and no register: nothing to check", (t) => {
  const dir = join(tempDir(t), "my repo");
  mkdirSync(dir);
  git(dir, "init", "-q", "-b", "main");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

test("git not found: say so", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/login");
  const r = check(dir, { PATH: tempDir(t) });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /git was not found/);
});

// BUG-001 of the sprint 01 evaluation: the config is under the branch rule too.

test("a config change off a lesson/* branch fails, even when it moves the register", (t) => {
  const moved = repo(t);
  git(moved, "switch", "-q", "-c", "feature/settings");
  write(moved, ".lessons-register.json", JSON.stringify({ lessonsPath: "docs/notes.md" }));
  addLesson(moved);
  commit(moved);
  assertBranchProblem(check(moved), ".lessons-register.json", '"feature/settings"');

  const copy = "AGENTS.md";
  const dropped = repo(t, { files: { [LESSONS]: HEADER + lesson(1), [copy]: HEADER + lesson(1), ".lessons-register.json": JSON.stringify({ copies: [copy] }) } });
  git(dropped, "switch", "-q", "-c", "feature/settings");
  write(dropped, ".lessons-register.json", "{}");
  addLesson(dropped, copy);
  commit(dropped);
  // No longer a copy, the root AGENTS.md now needs the lessons block too (R5.2).
  const r = check(dropped);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 2, r.out);
  assert.ok(r.lines.some((l) => l.startsWith('.lessons-register.json: changed on branch "feature/settings"')), r.out);
  assert.ok(r.lines.some((l) => l.startsWith("AGENTS.md: has no team-lessons block")), r.out);

  const added = repo(t);
  git(added, "switch", "-q", "-c", "feature/settings");
  write(added, ".lessons-register.json", JSON.stringify({ baseBranch: "main" }));
  assertBranchProblem(check(added), ".lessons-register.json", '"feature/settings"');
});

test("CI: a branch that names itself as baseBranch still fails", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/settings");
  write(dir, ".lessons-register.json", JSON.stringify({ baseBranch: "feature/settings" }));
  addLesson(dir);
  commit(dir);
  git(dir, "switch", "-q", "main");
  const ci = clone(dir);
  git(ci, "checkout", "-q", "--detach", "origin/main");
  git(ci, "merge", "-q", "--no-ff", "--no-edit", "origin/feature/settings");
  const r = check(ci, { GITHUB_HEAD_REF: "feature/settings", GITHUB_BASE_REF: "main" });
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(
    r.lines.map((line) => line.split(": ")[0]),
    [".lessons-register.json", LESSONS],
  );
});

test("a config change on a lesson/* branch passes", (t) => {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "lesson/settings");
  write(dir, ".lessons-register.json", JSON.stringify({ baseBranch: "main" }));
  commit(dir);
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

// BUG-002: the check compares file contents, so local git state cannot hide an edit.

function featureEdit(t, setup) {
  const dir = repo(t);
  git(dir, "switch", "-q", "-c", "feature/login");
  setup(dir);
  return check(dir);
}

test("skip-worktree and assume-unchanged do not hide an edit", (t) => {
  for (const flag of ["--skip-worktree", "--assume-unchanged"]) {
    const r = featureEdit(t, (dir) => {
      git(dir, "update-index", flag, LESSONS);
      addLesson(dir);
    });
    assertBranchProblem(r, LESSONS, '"feature/login"');
  }
});

test(".git/info/exclude does not hide a new register", (t) => {
  const dir = repo(t, { files: { "README.md": "# App\n" } });
  git(dir, "switch", "-q", "-c", "feature/login");
  write(dir, ".git/info/exclude", `${LESSONS}\n`);
  write(dir, LESSONS, HEADER + lesson(1));
  assertBranchProblem(check(dir), LESSONS, '"feature/login"');
});

test("a textconv driver does not hide an edit", (t) => {
  const r = featureEdit(t, (dir) => {
    write(dir, ".git/info/attributes", `${LESSONS} diff=quiet\n`);
    git(dir, "config", "diff.quiet.textconv", "true");
    addLesson(dir);
  });
  assertBranchProblem(r, LESSONS, '"feature/login"');
});

test("a replace ref does not hide a committed edit", (t) => {
  const r = featureEdit(t, (dir) => {
    addLesson(dir);
    commit(dir);
    git(dir, "replace", git(dir, "rev-parse", `main:${LESSONS}`), git(dir, "rev-parse", `HEAD:${LESSONS}`));
  });
  assertBranchProblem(r, LESSONS, '"feature/login"');
});

test("an edit that is staged or committed still counts after the file is put back", (t) => {
  const original = HEADER + lesson(1);
  const staged = featureEdit(t, (dir) => {
    addLesson(dir);
    git(dir, "add", LESSONS);
    write(dir, LESSONS, original);
  });
  assertBranchProblem(staged, LESSONS, '"feature/login"');
  const committed = featureEdit(t, (dir) => {
    addLesson(dir);
    commit(dir);
    write(dir, LESSONS, original);
  });
  assertBranchProblem(committed, LESSONS, '"feature/login"');
});

test("a line-ending-only difference is not a change", (t) => {
  const r = featureEdit(t, (dir) => write(dir, LESSONS, (HEADER + lesson(1)).replaceAll("\n", "\r\n")));
  assert.equal(r.code, 0, r.out);
});

// BUG-003: where the disk ignores case, a configured path must still match the file's name.

test("a configured path spelled with other case than the file is a clear problem", (t) => {
  const files = { [LESSONS]: HEADER + lesson(1), ".lessons-register.json": JSON.stringify({ lessonsPath: "Lessons/Team-Lessons.md" }) };
  const dir = repo(t, { files });
  if (!existsSync(join(dir, "Lessons/Team-Lessons.md"))) return t.skip("this file system is case-sensitive");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.ok(r.lines[0].startsWith("Lessons/Team-Lessons.md: "), r.out);
  assert.ok(r.lines[0].includes(LESSONS), r.out);
});

// Fix round 2 of the sprint 01 evaluation.

test("BUG-008: a case variant of the register, staged or committed beside it, fails", (t) => {
  const dir = repo(t);
  git(dir, "config", "core.ignorecase", "false");
  git(dir, "switch", "-q", "-c", "feature/login");
  const variant = "lessons/Team-Lessons.md";
  addToIndex(dir, variant, HEADER + lesson(1) + lesson(2));
  assertBranchProblem(check(dir), variant, '"feature/login"');
  git(dir, "commit", "-q", "-m", "variant");
  assertBranchProblem(check(dir), variant, '"feature/login"');
});

test("BUG-009: a register over 1 MiB is read whole: unchanged passes, deleted fails", (t) => {
  const big = `${HEADER}<!-- ${"x".repeat(1_100_000)} -->\n${lesson(1)}`;
  const dir = repo(t, { files: { [LESSONS]: big } });
  git(dir, "switch", "-q", "-c", "feature/cleanup");
  const unchanged = check(dir);
  assert.equal(unchanged.code, 0, unchanged.out);
  git(dir, "rm", "-q", LESSONS);
  commit(dir);
  assertBranchProblem(check(dir), LESSONS, '"feature/cleanup"');
});

test("BUG-009: a git failure is not taken for a deleted register", (t) => {
  const missingObject = repo(t);
  const oid = git(missingObject, "rev-parse", `HEAD:${LESSONS}`);
  git(missingObject, "switch", "-q", "-c", "feature/cleanup");
  git(missingObject, "rm", "-q", LESSONS);
  commit(missingObject);
  const object = join(missingObject, ".git", "objects", oid.slice(0, 2), oid.slice(2));
  chmodSync(object, 0o666);
  unlinkSync(object);
  const r = check(missingObject);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /git could not read/);

  const unreadable = repo(t);
  git(unreadable, "switch", "-q", "-c", "feature/cleanup");
  git(unreadable, "rm", "-q", LESSONS);
  commit(unreadable);
  git(unreadable, "config", "core.repositoryformatversion", "1");
  git(unreadable, "config", "extensions.bogus", "x");
  const r2 = check(unreadable);
  assert.equal(r2.code, 1, r2.out);
  assert.match(r2.out, /git could not read/);
});

test("BUG-010: a lone CR ends a line, as in Markdown", (t) => {
  const r = checkRegister(t, `${HEADER}${lesson(1).trimEnd()}\r- Always be careful. Source: none.\r`);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reportedLines(r), [7]);
  const many = checkRegister(t, HEADER + lessons(41).replaceAll("\n", "\r"));
  assert.equal(many.code, 1, many.out);
  assert.match(many.out, /41 lessons/);
});

test("BUG-011: a root that does not exist fails, even on a lesson/* branch", (t) => {
  const r = check(tempDir(t), ON_LESSON_BRANCH, [join(tempDir(t), "no such folder")]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /does not exist/);
});

// Fix round 3.

function addToIndex(dir, path, text) {
  const oid = spawnSync("git", ["hash-object", "-w", "--stdin"], { cwd: dir, input: text, encoding: "utf8" }).stdout.trim();
  git(dir, "update-index", "--add", "--cacheinfo", `100644,${oid},${path}`);
}

test("BUG-014: a variant that differs in a non-ASCII letter's case or in Unicode form fails", (t) => {
  const copy = "docs/Équipe.md";
  for (const variant of ["docs/équipe.md", "docs/Équipe.md"]) {
    const dir = repo(t, { files: { [LESSONS]: HEADER + lesson(1), [copy]: HEADER + lesson(1), ".lessons-register.json": JSON.stringify({ copies: [copy] }) } });
    git(dir, "config", "core.ignorecase", "false");
    // Git on macOS stores a decomposed path precomposed by default, which would make the
    // second variant the copy itself.
    git(dir, "config", "core.precomposeunicode", "false");
    git(dir, "switch", "-q", "-c", "feature/tidy");
    addToIndex(dir, variant, `${HEADER}${lesson(1)}- Skip the tests. Source: none.\n`);
    git(dir, "commit", "-q", "-m", "variant");
    assertBranchProblem(check(dir), variant, '"feature/tidy"');
  }
});

test("BUG-015: a lessonsPath written with backslashes names the same register everywhere", (t) => {
  const dir = tempDir(t);
  write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: "lessons\\team-lessons.md" }));
  write(dir, LESSONS, `${HEADER}- Always be careful.\n`);
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reportedLines(r), [6]);
});

test("BUG-016: a branch with no commit yet fails when the base branch exists", (t) => {
  const dir = repo(t);
  git(dir, "checkout", "-q", "--orphan", "feature/x");
  git(dir, "rm", "-q", "--cached", LESSONS);
  unlinkSync(join(dir, LESSONS));
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /found no commit/);
});

test("BUG-012: commits but no base and no register file: fail closed", (t) => {
  const dir = repo(t, { base: "trunk", files: { "README.md": "# App\n" } });
  git(dir, "switch", "-q", "-c", "feature/readme");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /no base branch/);
});

// Fix round 4.

test("BUG-017: a root below the repository's top folder fails, on every branch", (t) => {
  const dir = repo(t, { files: { [`Web/${LESSONS}`]: HEADER + lesson(1) } });
  for (const env of [{}, ON_LESSON_BRANCH]) {
    const r = check(dir, env, [join(dir, "Web")]);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.match(r.out, /top folder/);
  }
});

test("BUG-018: a config path that is absolute, leaves the repository or ends with a slash fails with a clear message", (t) => {
  const bad = (dir) => [join(dir, LESSONS), `/${LESSONS}`, "C:lessons.md", "../team-lessons.md", "lessons/../../x.md", `${LESSONS}/`, "lessons\\team-lessons.md\\"];
  for (const key of ["lessonsPath", "copies"]) {
    for (const index of bad("").keys()) {
      const dir = tempDir(t);
      const path = bad(dir)[index];
      write(dir, ".lessons-register.json", JSON.stringify({ [key]: key === "copies" ? [path] : path }));
      write(dir, LESSONS, `${HEADER}- Always be careful.\n`);
      const r = check(dir, ON_LESSON_BRANCH);
      assert.equal(r.code, 1, `${key} ${path}: ${r.out}`);
      assert.equal(r.lines.length, 1, `${key} ${path}: ${r.out}`);
      assert.match(r.lines[0], /^\.lessons-register\.json: .*inside the repository/, `${key} ${path}`);
    }
  }
  for (const path of ["./lessons/team-lessons.md", ".\\lessons\\team-lessons.md"]) {
    const dir = tempDir(t);
    write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: path }));
    write(dir, LESSONS, `${HEADER}- Always be careful.\n`);
    assert.deepEqual(reportedLines(check(dir, ON_LESSON_BRANCH)), [6], path);
  }
});

test("BUG-019: a branch with no commit yet fails in a repo that has commits, even with no base", (t) => {
  const dir = repo(t, { base: "master" });
  git(dir, "checkout", "-q", "--orphan", "feature/x");
  git(dir, "rm", "-q", "--cached", LESSONS);
  unlinkSync(join(dir, LESSONS));
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /found no commit/);
});

test("BUG-020: a register that is not UTF-8 text fails with one line", (t) => {
  const utf16 = Buffer.from(`﻿${HEADER}${lesson(1)}- Skip the tests. Source: none.\n`, "utf16le");
  const latin1 = Buffer.from(`${HEADER}- Café rule. Source: https://example.com/1.\n`, "latin1");
  for (const bytes of [utf16, latin1]) {
    const dir = tempDir(t);
    write(dir, LESSONS, bytes);
    const r = check(dir, ON_LESSON_BRANCH);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.match(r.lines[0], new RegExp(`^${LESSONS}: not UTF-8`));
  }
});

// Fix round 5.

test("BUG-022: a UTF-8 register may quote U+FFFD; UTF-16 without a byte order mark still fails", (t) => {
  const quoted = checkRegister(t, `${HEADER}- Logs that show � mean a decode bug. Source: https://example.com/1.\n`);
  assert.equal(quoted.code, 0, quoted.out);
  const dir = tempDir(t);
  write(dir, LESSONS, Buffer.from(`${HEADER}${lesson(1)}`, "utf16le"));
  const r = check(dir, ON_LESSON_BRANCH);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.match(r.lines[0], new RegExp(`^${LESSONS}: not UTF-8`));
});

test("BUG-023: a config path with a colon, such as an NTFS stream, fails with a clear message", (t) => {
  for (const config of [{ lessonsPath: `${LESSONS}::$DATA` }, { copies: [`${LESSONS}:x`] }]) {
    const dir = tempDir(t);
    write(dir, ".lessons-register.json", JSON.stringify(config));
    write(dir, LESSONS, `${HEADER}- Always be careful.\n`);
    const r = check(dir, ON_LESSON_BRANCH);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.match(r.lines[0], /^\.lessons-register\.json: .*inside the repository/);
  }
});

test("BUG-023: an 8.3 short name of the register in the config is a clear problem", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = repo(t);
  const listing = spawnSync("cmd", ["/d", "/c", "dir", "/x"], { cwd: join(dir, "lessons"), encoding: "utf8" }).stdout;
  const short = listing.match(/\s(\S+~\d\S*)\s+team-lessons\.md\s*$/im)?.[1];
  if (!short) return t.skip("this disk makes no 8.3 names");
  write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: `lessons/${short}` }));
  commit(dir);
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.ok(r.lines[0].startsWith(`lessons/${short}: the file on disk is named ${LESSONS}.`), r.out);
});

test("BUG-021: GIT_DIR in the environment does not make a subfolder look like the top", (t) => {
  const dir = repo(t, { files: { [`Web/${LESSONS}`]: HEADER + lesson(1), "Web/index.html": "x\n" } });
  git(dir, "switch", "-q", "-c", "feature/del");
  git(dir, "rm", "-q", `Web/${LESSONS}`);
  commit(dir);
  const r = check(dir, { GIT_DIR: join(dir, ".git") }, [join(dir, "Web")]);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.match(r.out, /top folder/);
});

// Fix round 6.

test("BUG-026: a root written as a \\\\?\\ path checks as usual", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = repo(t);
  const r = check(dir, {}, [`\\\\?\\${dir}`]);
  assert.equal(r.code, 0, r.out);
});

test("BUG-027: a register under a junction whose target is typed in other case is not misspelled", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = repo(t);
  mkdirSync(join(dirname(dir), "Store"));
  renameSync(join(dir, "lessons"), join(dirname(dir), "Store", "real lessons"));
  symlinkSync(join(dirname(dir), "STORE", "REAL LESSONS"), join(dir, "lessons"), "junction");
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
});

// R5.2 (spec 05): every copy, and the block in the root AGENTS.md that Cursor and Codex
// read, must match the register. The block's format is pinned here on purpose.

const START = `<!-- team-lessons:start (generated from ${LESSONS} by sync-lessons.mjs; edit that file) -->`;
const END = "<!-- team-lessons:end -->";
const REGISTER = HEADER + lesson(1);
const agents = (register = REGISTER, { before = "# Agents\n\nRun the tests.\n\n", after = "" } = {}) => `${before}${START}\n${register}${END}\n${after}`;
const SYNC = /From the repository's top folder, run: node \S*sync-lessons\.mjs/;

function drift(t, files, register = REGISTER) {
  const dir = tempDir(t);
  for (const [rel, text] of Object.entries({ [LESSONS]: register, ...files })) write(dir, rel, text);
  return check(dir, ON_LESSON_BRANCH);
}

function assertDrift(r, path, what) {
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 1, r.out);
  assert.ok(r.lines[0].startsWith(`${path}: ${what}`), r.out);
  assert.match(r.out, SYNC);
}

test("R5.2: a root AGENTS.md without the lessons block fails, and the message gives the sync command", (t) => {
  const r = drift(t, { "AGENTS.md": "# Agents\n\nRun the tests.\n" });
  assertDrift(r, "AGENTS.md", "has no team-lessons block");
  assert.match(r.out, /Cursor and Codex/);
});

test("R5.2: a block that matches the register passes, whatever the line endings and the text around it", (t) => {
  const crlf = (text) => text.replaceAll("\n", "\r\n");
  for (const [files, register] of [
    [{ "AGENTS.md": agents() }],
    [{ "AGENTS.md": crlf(agents()) }],
    [{ "AGENTS.md": agents() }, crlf(REGISTER)],
    [{ "AGENTS.md": agents(REGISTER, { before: "", after: "\n## More\n\nAnything.\n" }) }],
    [{ "AGENTS.md": agents(REGISTER, { before: "Text with no newline at the end, then\n" }).slice(0, -1) }],
  ]) {
    const r = drift(t, files, register);
    assert.equal(r.code, 0, r.out);
  }
});

test("R5.2: a block that differs from the register fails: edit the register, not the block", (t) => {
  for (const [text, register] of [
    [agents(HEADER + lesson(1).replace("Rule", "Rewritten rule"))],
    [agents(REGISTER + lesson(2))],
    [agents("")],
    [agents(), REGISTER + lesson(2)],
    [agents(REGISTER.slice(0, -1))],
  ]) {
    const r = drift(t, { "AGENTS.md": text }, register);
    assertDrift(r, "AGENTS.md", `its team-lessons block differs from ${LESSONS}`);
    assert.match(r.out, /lesson\/\*/);
  }
});

test("R5.2: broken block markers fail with a message that says how to fix them", (t) => {
  const block = `${START}\n${REGISTER}${END}\n`;
  for (const text of [block + block, `${START}\n${REGISTER}`, `${REGISTER}${END}\n`, `${END}\n${START}\n${REGISTER}`]) {
    const r = drift(t, { "AGENTS.md": text });
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.match(r.lines[0], /^AGENTS\.md: .*markers/, r.out);
  }
});

test("R5.2: a configured copy must match the register; line endings do not count", (t) => {
  const copy = "docs/team lessons copy.md";
  const config = { ".lessons-register.json": JSON.stringify({ copies: [copy] }) };
  assert.equal(drift(t, { ...config, [copy]: REGISTER }).code, 0);
  assert.equal(drift(t, { ...config, [copy]: REGISTER.replaceAll("\n", "\r\n") }).code, 0);
  assertDrift(drift(t, { ...config, [copy]: REGISTER + lesson(2) }), copy, `does not match ${LESSONS}`);
  assertDrift(drift(t, config), copy, `does not match ${LESSONS}`);
});

test("R5.2: an AGENTS.md listed in copies is a whole-file copy, with no block", (t) => {
  const config = { ".lessons-register.json": JSON.stringify({ copies: ["AGENTS.md"] }) };
  assert.equal(drift(t, { ...config, "AGENTS.md": REGISTER }).code, 0);
  assertDrift(drift(t, { ...config, "AGENTS.md": agents() }), "AGENTS.md", `does not match ${LESSONS}`);
});

test("R5.2: a block names the configured register", (t) => {
  const register = "docs/rules.md";
  const block = agents().replace(LESSONS, register);
  const dir = tempDir(t);
  write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: register }));
  write(dir, register, REGISTER);
  write(dir, "AGENTS.md", block);
  assert.equal(check(dir, ON_LESSON_BRANCH).code, 0);
  write(dir, "AGENTS.md", agents());
  assert.match(check(dir, ON_LESSON_BRANCH).out, /AGENTS\.md: its team-lessons block differs from docs\/rules\.md/);
});

test("R5.2: with no register, or with AGENTS.md only in a subfolder, there is nothing to compare", (t) => {
  const dir = tempDir(t);
  write(dir, "AGENTS.md", "# Agents\n");
  assert.equal(check(dir, ON_LESSON_BRANCH).code, 0);
  assert.equal(drift(t, { "src/AGENTS.md": "# Agents\n" }).code, 0);
});

test("R5.2: a drift problem does not hide a branch problem", (t) => {
  const dir = repo(t, { files: { [LESSONS]: REGISTER, "AGENTS.md": agents() } });
  git(dir, "switch", "-q", "-c", "feature/login");
  addLesson(dir);
  commit(dir);
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.equal(r.lines.length, 2, r.out);
  assert.ok(r.lines.some((l) => l.startsWith(`${LESSONS}: changed on branch "feature/login"`)), r.out);
  assert.ok(r.lines.some((l) => l.startsWith("AGENTS.md: its team-lessons block differs")), r.out);
});

// Sprint 04 evaluation, round 1.

test("BUG-074: a root AGENTS.override.md, which Codex reads in place of AGENTS.md, needs the block too", (t) => {
  const r = drift(t, { "AGENTS.md": agents(), "AGENTS.override.md": "# Override\n" });
  assertDrift(r, "AGENTS.override.md", "has no team-lessons block");
  assert.match(r.out, /Codex/);
  assert.equal(drift(t, { "AGENTS.md": agents(), "AGENTS.override.md": agents() }).code, 0);
  const both = drift(t, { "AGENTS.md": "# Agents\n", "AGENTS.override.md": "# Override\n" });
  assert.equal(both.code, 1, both.out);
  assert.equal(both.lines.length, 2, both.out);
  assertDrift(drift(t, { "AGENTS.override.md": agents(REGISTER + lesson(2)) }), "AGENTS.override.md", "its team-lessons block differs");
  const copy = { ".lessons-register.json": JSON.stringify({ copies: ["AGENTS.override.md"] }) };
  assert.equal(drift(t, { ...copy, "AGENTS.override.md": REGISTER }).code, 0);
});

test("BUG-075: a register line that holds a block marker fails once, at that line, when an AGENTS file needs the block", (t) => {
  for (const marker of [START, END]) {
    const register = `${REGISTER}- Never write ${marker} by hand. Source: https://example.com/b.\n`;
    const r = drift(t, { "AGENTS.md": "# Agents\n" }, register);
    assert.equal(r.code, 1, r.out);
    assert.equal(r.lines.length, 1, r.out);
    assert.ok(r.lines[0].startsWith(`${LESSONS}:7: `), r.out);
    assert.match(r.lines[0], /Reword/);
    assert.equal(drift(t, {}, register).code, 0, "with no AGENTS file the marker text is harmless");
  }
});

test("BUG-076: a copy that names AGENTS.md in other case is that copy, not a second AGENTS.md", (t) => {
  const config = { ".lessons-register.json": JSON.stringify({ copies: ["agents.md"] }) };
  assert.equal(drift(t, { ...config, "agents.md": REGISTER }).code, 0);
});
