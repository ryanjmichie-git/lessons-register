import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const folder = join(dirname(fileURLToPath(import.meta.url)), "..", "templates", "claude", "skills", "propose-lesson");
const skill = readFileSync(join(folder, "SKILL.md"), "utf8");
const [, front, body] = skill.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
const fields = Object.fromEntries((front ?? "").split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 1).trim()]));

test("AC-05.3: the frontmatter holds name and description only, each on one line", () => {
  assert.ok(front, "SKILL.md starts with a --- frontmatter block");
  assert.deepEqual(Object.keys(fields), ["name", "description"]);
});

test("AC-05.3: the name is [a-z0-9-], at most 64 characters, and matches its folder", () => {
  assert.match(fields.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(fields.name.length <= 64);
  assert.equal(fields.name, basename(folder));
});

test("AC-05.3: the description is plain YAML text of 1 to 1,024 characters", () => {
  // A colon and a space, or a leading quote or indicator, would break plain YAML, and
  // Claude Code then loads the skill without its description.
  const { description } = fields;
  assert.ok(description.length >= 1 && description.length <= 1024, `${description.length} characters`);
  assert.doesNotMatch(description, /: | #/);
  assert.doesNotMatch(description, /^[-?:,[\]{}#&*!|>'"%@`]/);
});

test("AC-05.4: the description says when to use the skill and when not", () => {
  const { description } = fields;
  assert.match(description, /make that a team lesson/i);
  assert.match(description, /proposed lessons/i);
  assert.match(description, /reviewer/i);
  assert.match(description, /personal preference/i);
  assert.match(description, /own memory/i);
});

test("R5.3: the body carries every step of the propose-lesson flow", () => {
  for (const [step, pattern] of [
    ["one line with a source a teammate can open", /Source: <[^>]+>/],
    ["stop on a duplicate", /duplicate/i],
    ["stop on a conflict", /conflict/i],
    ["stop on a full register", /40 lessons/],
    ["require a clean working tree", /git status --porcelain/],
    ["branch lesson/<slug> from the base branch", /git switch -c lesson\/<slug> <base>/],
    ["run verify, and sync when a copy drifts", /sync command/],
    ["commit", /## \d+\. Commit/],
    ["ask before push or pull request", /Ask the person before you push the branch or open a pull request/],
    ["switch back", /Switch back/],
    ["without git, the guard's prompt is the approval", /not in a git repository/],
  ]) {
    assert.match(body, pattern, step);
  }
});
