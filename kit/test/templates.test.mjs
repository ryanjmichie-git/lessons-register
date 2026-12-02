import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const kit = join(dirname(fileURLToPath(import.meta.url)), "..");
const template = (rel) => readFileSync(join(kit, "templates", "lessons", rel), "utf8");
// The default lessonsPath (spec 00); the templates are written for it.
const LESSONS = "lessons/team-lessons.md";

function withRegister(t, files = {}) {
  const dir = mkdtempSync(join(tmpdir(), "templates "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries({ [LESSONS]: template("team-lessons.md"), ...files })) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  return dir;
}

const node = (script, dir) => spawnSync(process.execPath, [join(kit, "bin", script), dir], { cwd: dir, encoding: "utf8", env: { ...process.env, GITHUB_HEAD_REF: "lesson/test" } });

test("R5.5: the register template passes the lesson check and holds no lessons", (t) => {
  const r = node("check-lessons.mjs", withRegister(t));
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /0 lessons/);
});

test("R5.5: the AGENTS.md section template is exactly what sync writes for the register template", (t) => {
  const dir = withRegister(t, { "AGENTS.md": "" });
  const r = node("sync-lessons.mjs", dir);
  assert.equal(r.status, 0, r.stdout);
  assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8"), template("agents-md-section.md"));
});

test("R5.5: the CLAUDE.md template imports the default register on a line of its own", () => {
  const lines = template("claude-md-import.md").split(/\r?\n/);
  assert.ok(lines.includes(`@${LESSONS}`), lines.join("\n"));
  assert.ok(!lines.some((line) => line.startsWith("```")), "an import inside a code block is not loaded");
});
