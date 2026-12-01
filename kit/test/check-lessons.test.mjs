import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GITHUB_")));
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

test("no register file: nothing to check", (t) => {
  const r = check(tempDir(t), ON_LESSON_BRANCH);
  assert.equal(r.code, 0, r.out);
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
