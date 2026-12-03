import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { FILES, FOLDERS, NAMES } from "../bin/guard-instructions.mjs";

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

const github = (rel) => readFileSync(join(kit, "templates", "github", rel), "utf8");
const trimmedLines = (text) => text.split(/\r?\n/).map((line) => line.trim());

test("AC-06.1: the workflow runs verify on pull requests and on pushes to main, on Windows, Linux and macOS, with Node 24 and full history", () => {
  const text = github("workflows/verify.yml");
  const lines = trimmedLines(text);
  assert.match(text, /^on:\r?\n {2}push:\r?\n {4}branches: \[main\]\r?\n {2}pull_request:\r?\n/m);
  for (const line of ["fail-fast: false", "os: [windows-latest, ubuntu-latest, macos-latest]", "runs-on: ${{ matrix.os }}", "fetch-depth: 0", "node-version: '24'", "- run: npm run verify"]) {
    assert.ok(lines.includes(line), `missing: ${line}`);
  }
});

test("R6.1 (F1): the workflow runs both kit checks itself, so an edit to package.json cannot switch them off", () => {
  const lines = trimmedLines(github("workflows/verify.yml"));
  assert.ok(lines.includes("KIT: .claude/hooks"), "the scripts' folder, where the settings template puts the guard");
  assert.deepEqual(
    lines.filter((line) => line.startsWith("- run:")),
    ["- run: node ${{ env.KIT }}/check-lessons.mjs", "- run: node ${{ env.KIT }}/check-instructions.mjs", "- run: npm run verify"],
  );
});

test("AC-06.1: the workflow uses the current major of each action (docs/research/github-codeowners-protection.md, section 9)", () => {
  const uses = trimmedLines(github("workflows/verify.yml")).filter((line) => line.startsWith("- uses:"));
  assert.deepEqual(uses, ["- uses: actions/checkout@v7", "- uses: actions/setup-node@v7"]);
});

test("R6.2: CODEOWNERS has a line for every name, folder and file the guard protects, the register, the config and CODEOWNERS", () => {
  const lines = trimmedLines(github("CODEOWNERS")).filter((line) => line !== "" && !line.startsWith("#"));
  const patterns = lines.map((line) => line.split(/\s+/)[0]);
  for (const line of lines) assert.match(line, /^\S+\s+@OWNER$/, `a line without the @OWNER placeholder: ${line}`);
  // A pattern without a slash before its end matches at any depth, as the guard does;
  // GitHub reads .github/ only at the top folder.
  const expected = new Set(["SKILL.md", "/lessons/team-lessons.md", "/.lessons-register.json"]);
  for (const name of NAMES.filter((name) => name !== ".git")) expected.add(name);
  for (const rel of [...FOLDERS, ...FILES].filter((rel) => rel !== ".git")) {
    const first = rel.split("/")[0];
    expected.add(first === ".github" ? `/${rel}${FOLDERS.includes(rel) ? "/" : ""}` : `${first}/`);
  }
  for (const pattern of expected) assert.ok(patterns.includes(pattern), `no line for ${pattern}`);
  assert.match(github("CODEOWNERS"), /^#.*\bcop(y|ies)\b/im, "a commented line says to add each copy of the register");
});
