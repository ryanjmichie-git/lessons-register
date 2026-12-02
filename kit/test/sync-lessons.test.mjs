import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SYNC = join(here, "..", "bin", "sync-lessons.mjs");
const CHECK = join(here, "..", "bin", "check-lessons.mjs");
const LESSONS = "lessons/team-lessons.md";
const REGISTER = "# Team lessons\n\n- Run the tests first. Source: https://example.com/runs/1.\n";
const START = `<!-- team-lessons:start (generated from ${LESSONS} by sync-lessons.mjs; edit that file) -->`;
const END = "<!-- team-lessons:end -->";
const ON_LESSON_BRANCH = { GITHUB_HEAD_REF: "lesson/test" };

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "sync lessons "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function setup(t, files = {}) {
  const dir = tempDir(t);
  for (const [rel, text] of Object.entries({ [LESSONS]: REGISTER, ...files })) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  return dir;
}

function run(script, dir, env = {}) {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GITHUB_")));
  const r = spawnSync(process.execPath, [script, dir], { cwd: dir, encoding: "utf8", env: { ...clean, ...env } });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, lines: `${r.stdout}${r.stderr}`.trim().split(/\r?\n/) };
}

const sync = (dir) => run(SYNC, dir);
const check = (dir) => run(CHECK, dir, ON_LESSON_BRANCH);
const text = (dir, rel) => readFileSync(join(dir, rel), "utf8");

test("R5.2: sync appends the block to an AGENTS.md that has none, keeps the rest, and the check then passes", (t) => {
  const before = "# Agents\r\n\r\nRun the tests.";
  const dir = setup(t, { "AGENTS.md": before });
  assert.equal(check(dir).code, 1);
  const r = sync(dir);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(r.lines, ["sync-lessons: wrote AGENTS.md"]);
  assert.equal(text(dir, "AGENTS.md"), `${before}\n\n${START}\n${REGISTER}${END}\n`);
  const c = check(dir);
  assert.equal(c.code, 0, c.out);
});

test("R5.2: sync replaces a stale block in place; a second run changes nothing and says so", (t) => {
  const stale = `# Agents\n\n${START}\nold text\n${END}\n\n## After\n\nKeep me.\n`;
  const dir = setup(t, { "AGENTS.md": stale });
  assert.equal(sync(dir).code, 0);
  assert.equal(text(dir, "AGENTS.md"), `# Agents\n\n${START}\n${REGISTER}${END}\n\n## After\n\nKeep me.\n`);
  const again = sync(dir);
  assert.equal(again.code, 0, again.out);
  assert.equal(again.lines.length, 1, again.out);
  assert.match(again.lines[0], /^sync-lessons: nothing to change/);
  assert.equal(check(dir).code, 0);
});

test("R5.2: sync writes each configured copy, making its folder, as the register's exact bytes", (t) => {
  const register = REGISTER.replaceAll("\n", "\r\n") + "- Équipe. Source: https://example.com/é.\r\n";
  const copies = ["docs/team lessons copy.md", ".cursor/rules/team-lessons.mdc"];
  const dir = setup(t, { [LESSONS]: register, ".lessons-register.json": JSON.stringify({ copies }), [copies[0]]: "stale\n" });
  const r = sync(dir);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(r.lines.slice(0, 2).sort(), copies.map((copy) => `sync-lessons: wrote ${copy}`).sort());
  for (const copy of copies) assert.deepEqual(readFileSync(join(dir, copy)), readFileSync(join(dir, LESSONS)));
  assert.equal(check(dir).code, 0);
});

test("R5.2: with no AGENTS.md, sync does not create one and says why it matters", (t) => {
  const dir = setup(t);
  const r = sync(dir);
  assert.equal(r.code, 0, r.out);
  assert.equal(existsSync(join(dir, "AGENTS.md")), false);
  assert.match(r.out, /no AGENTS\.md/);
  assert.match(r.out, /Cursor and Codex/);
});

test("R5.2: broken markers: sync writes nothing at all and says how to fix them", (t) => {
  const copy = "docs/copy.md";
  const broken = `# Agents\n\n${START}\nno end marker\n`;
  const dir = setup(t, { "AGENTS.md": broken, ".lessons-register.json": JSON.stringify({ copies: [copy] }) });
  const r = sync(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /markers/);
  assert.equal(text(dir, "AGENTS.md"), broken);
  assert.equal(existsSync(join(dir, copy)), false);
});

test("R5.2: sync refuses with no register, or with a config it cannot use", (t) => {
  const none = tempDir(t);
  writeFileSync(join(none, "AGENTS.md"), "# Agents\n");
  const r = sync(none);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, new RegExp(`${LESSONS}.*not found`));
  assert.equal(text(none, "AGENTS.md"), "# Agents\n");

  const bad = setup(t, { ".lessons-register.json": "{ not json" });
  const b = sync(bad);
  assert.equal(b.code, 1, b.out);
  assert.match(b.out, /\.lessons-register\.json/);
});

test("R5.2: nothing sync writes leads outside the repository", (t) => {
  for (const kind of ["file", "dangling", "folder"]) {
    const outside = tempDir(t);
    const copy = kind === "folder" ? "linked/copy.md" : "docs/copy.md";
    const dir = setup(t, { ".lessons-register.json": JSON.stringify({ copies: [copy] }), "AGENTS.md": "# Agents\n" });
    try {
      if (kind === "file") {
        writeFileSync(join(outside, "target.md"), "outside\n");
        mkdirSync(join(dir, "docs"));
        symlinkSync(join(outside, "target.md"), join(dir, copy), "file");
      } else if (kind === "dangling") {
        mkdirSync(join(dir, "docs"));
        symlinkSync(join(outside, "missing.md"), join(dir, copy), "file");
      } else {
        symlinkSync(outside, join(dir, "linked"), "junction");
      }
    } catch (error) {
      if (error.code === "EPERM") {
        t.diagnostic(`${kind}: symbolic links not allowed here; skipped`);
        continue;
      }
      throw error;
    }
    const r = sync(dir);
    assert.equal(r.code, 1, `${kind}: ${r.out}`);
    assert.match(r.out, /outside the repository|not a plain file/, kind);
    assert.equal(text(dir, "AGENTS.md"), "# Agents\n", `${kind}: nothing was written`);
    assert.equal(existsSync(join(outside, "missing.md")), false, kind);
    assert.equal(existsSync(join(outside, "copy.md")), false, kind);
    if (kind === "file") assert.equal(text(outside, "target.md"), "outside\n");
  }
});

test("R5.2: a copy linked to a file inside the repository is written through the link", (t) => {
  const copy = "docs/copy.md";
  const dir = setup(t, { ".lessons-register.json": JSON.stringify({ copies: [copy] }), "store/real.md": "stale\n" });
  mkdirSync(join(dir, "docs"));
  try {
    symlinkSync(join(dir, "store", "real.md"), join(dir, copy), "file");
  } catch (error) {
    if (error.code === "EPERM") return t.skip("symbolic links not allowed here");
    throw error;
  }
  const r = sync(dir);
  assert.equal(r.code, 0, r.out);
  assert.equal(text(dir, "store/real.md"), REGISTER);
});

// Sprint 04 evaluation, round 1.

test("BUG-074: sync writes the block into a root AGENTS.override.md as well", (t) => {
  const dir = setup(t, { "AGENTS.md": "# Agents\n", "AGENTS.override.md": "# Override\n" });
  const r = sync(dir);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(r.lines.sort(), ["sync-lessons: wrote AGENTS.md", "sync-lessons: wrote AGENTS.override.md"]);
  assert.equal(text(dir, "AGENTS.override.md"), `# Override\n\n${START}\n${REGISTER}${END}\n`);
  assert.equal(check(dir).code, 0);
});

test("BUG-075: sync refuses a register that holds a block marker, and writes nothing", (t) => {
  const register = `${REGISTER}- Never write ${END} by hand. Source: https://example.com/b.\n`;
  const dir = setup(t, { [LESSONS]: register, "AGENTS.md": "# Agents\n" });
  const r = sync(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, new RegExp(`^${LESSONS}:4: .*Reword`, "m"));
  assert.equal(text(dir, "AGENTS.md"), "# Agents\n");
});

test("BUG-076: copies [\"agents.md\"]: one sync leaves the check green, and a second run changes nothing", (t) => {
  const dir = setup(t, { ".lessons-register.json": JSON.stringify({ copies: ["agents.md"] }), "agents.md": "old\n" });
  assert.equal(sync(dir).code, 0);
  const c = check(dir);
  assert.equal(c.code, 0, c.out);
  assert.match(sync(dir).out, /nothing to change/);
});

// Sprint 04 evaluation, round 2: a configured name that is not the file's own.

test("BUG-080: a copy named by an 8.3 short name: sync writes nothing and names the file's own name", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = setup(t, { "AGENTS.override.md": "# Override\n" });
  const listing = spawnSync("cmd", ["/d", "/c", "dir", "/x"], { cwd: dir, encoding: "utf8" }).stdout;
  const short = listing.match(/\s(\S+~\d\S*)\s+AGENTS\.override\.md\s*$/im)?.[1];
  if (!short) return t.skip("this disk makes no 8.3 names");
  writeFileSync(join(dir, ".lessons-register.json"), JSON.stringify({ copies: [short] }));
  const r = sync(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, new RegExp(`^${short.replace(".", "\.")}: the file on disk is named AGENTS\.override\.md`, "m"));
  assert.equal(text(dir, "AGENTS.override.md"), "# Override\n");
});

test("BUG-080: on a disk that ignores case, a configured name in other case: sync writes nothing", (t) => {
  const dir = setup(t, { "docs/copy.md": "stale\n", ".lessons-register.json": JSON.stringify({ copies: ["DOCS/Copy.md"] }) });
  if (!existsSync(join(dir, "DOCS", "Copy.md"))) return t.skip("this disk tells case apart");
  const r = sync(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^DOCS\/Copy\.md: the file on disk is named docs\/copy\.md/m);
  assert.equal(text(dir, "docs/copy.md"), "stale\n");
});
