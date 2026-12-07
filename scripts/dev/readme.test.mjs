// The README's setup sections, run as a reader would (AC-07.2), the guide's length
// (AC-07.3), and every local link in the adopter docs (AC-07.4). Dev-only: it reads
// this repo's README and docs, which are not part of the kit.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const README = readFileSync(join(ROOT, "README.md"), "utf8");
const GUIDE = "docs/GUARDING-INSTRUCTION-FILES.md";

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "readme test "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function section(title) {
  const lines = README.split(/\r?\n/);
  const start = lines.indexOf(`## ${title}`);
  assert.notEqual(start, -1, `README.md has no "## ${title}" section`);
  const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

const ticks = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

// A setup section's steps, in order: each line of a plain code block is a command, a
// json block is merged into package.json, and a table row whose first cell names a
// `kit/` path is a copy.
function steps(lines) {
  const out = [];
  let fence = null;
  let body = [];
  for (const line of lines) {
    const mark = line.match(/^\s*```(\w*)\s*$/);
    if (mark && fence === null) [fence, body] = [mark[1], []];
    else if (mark) {
      if (fence === "json") out.push({ json: JSON.parse(body.join("\n")) });
      else for (const cmd of body.map((l) => l.trim()).filter(Boolean)) out.push({ cmd });
      fence = null;
    } else if (fence !== null) body.push(line);
    else {
      const cells = line.split("|").slice(1, -1);
      if (cells.length === 2 && cells[0].includes("`kit/")) out.push({ copy: { from: ticks(cells[0]), to: cells[1] } });
    }
  }
  return out;
}

// The first path in the From cell is from the repo root; any later bare name sits in
// the same folder. A To cell that starts with "Append to" adds the file's text.
function copy(repo, { from, to }) {
  const [first, ...rest] = from;
  const target = ticks(to)[0];
  for (const src of [first, ...rest.map((name) => join(dirname(first), name))]) {
    assert.ok(existsSync(join(ROOT, src)), `README.md copies ${src}, which is not in this repository`);
    if (/^\s*append to\b/i.test(to)) appendFileSync(join(repo, target), `\n${readFileSync(join(ROOT, src), "utf8")}`);
    else {
      const dest = target.endsWith("/") ? join(repo, target, basename(src)) : join(repo, target);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(join(ROOT, src), dest, { recursive: true });
    }
  }
}

const env = (extra = {}) => ({ ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT_|GITHUB_|CLAUDE_)/i.test(key))), ...extra });

// Every README command runs with a temp home, so none can reach the real profile.
function tempHome(dir) {
  const [home, config] = ["home", "config"].map((name) => join(dir, name));
  for (const folder of [home, config]) mkdirSync(folder);
  return { config, environment: env({ HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: config }) };
}

function run(cmd, cwd, environment) {
  const r = spawnSync(cmd, { cwd, env: environment, shell: true, encoding: "utf8" });
  assert.equal(r.status, 0, `README command failed: ${cmd}\n${r.stdout}${r.stderr}`);
  return r.stdout;
}

// git, node and npm commands are run; any other command must be a manual check.
function runnable(cmd) {
  if (/^(git|node|npm) /.test(cmd)) return true;
  assert.ok(section("Manual checks").join("\n").includes(cmd), `README command is neither run by this test nor in "Manual checks": ${cmd}`);
  return false;
}

function git(cwd, ...args) {
  const r = spawnSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8", env: env() });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
}

test("AC-07.2: the README's repository setup, run as written, passes verify and guards CLAUDE.md", (t) => {
  const dir = tempDir(t);
  const repo = join(dir, "my repo");
  mkdirSync(repo);
  const { environment } = tempHome(dir);
  git(repo, "init", "-q", "-b", "main");
  writeFileSync(join(repo, "package.json"), `${JSON.stringify({ name: "app", private: true }, null, 2)}\n`);
  writeFileSync(join(repo, "AGENTS.md"), "# Agents\n\nRead the code before you change it.\n");
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "start");

  const done = steps(section("Set up a repository"));
  assert.ok(done.some((step) => step.copy) && done.some((step) => step.cmd), "the repository setup has a copy table and commands");
  const outputs = new Map();
  for (const step of done) {
    if (step.copy) copy(repo, step.copy);
    else if (step.json) {
      const pkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
      pkg.scripts = { ...pkg.scripts, ...step.json.scripts };
      writeFileSync(join(repo, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
    } else if (runnable(step.cmd)) outputs.set(step.cmd, run(step.cmd, repo, environment));
  }

  // What the setup is for: verify runs both kit checks, Claude Code loads the register, the skill is there.
  assert.match(outputs.get("npm run verify") ?? "", /check-lessons: ok[\s\S]*check-instructions: ok/);
  assert.ok(readFileSync(join(repo, "CLAUDE.md"), "utf8").includes("@lessons/team-lessons.md"), "CLAUDE.md imports the register");
  assert.ok(existsSync(join(repo, ".claude/skills/propose-lesson/SKILL.md")), "the propose-lesson skill is in place");

  // Claude Code runs the hook the settings name, with the project folder in place of the variable.
  const settings = JSON.parse(readFileSync(join(repo, ".claude/settings.json"), "utf8"));
  const handler = settings.hooks.PreToolUse[0].hooks[0];
  const script = handler.args[0].replace("${CLAUDE_PROJECT_DIR}", () => repo);
  const input = {
    session_id: "test",
    transcript_path: join(repo, "t.jsonl"),
    cwd: repo,
    permission_mode: "default",
    hook_event_name: "PreToolUse",
    tool_name: "Edit",
    tool_input: { file_path: join(repo, "CLAUDE.md"), old_string: "a", new_string: "b" },
    tool_use_id: "toolu_test",
  };
  const r = spawnSync(handler.command, [script], { input: JSON.stringify(input), encoding: "utf8", env: environment });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
});

test("AC-07.2: the README's user-profile setup, run as written with a temp home, installs the guard there", (t) => {
  const dir = tempDir(t);
  const work = join(dir, "work");
  mkdirSync(work);
  const { config, environment } = tempHome(dir);

  const done = [...steps(section("Get the kit")), ...steps(section("Set up your user profile"))];
  assert.ok(done.some((step) => step.cmd?.includes("--apply")), "the user-profile setup runs the installer with --apply");
  assert.ok(done.every((step) => step.cmd), "the user-profile setup is commands only");
  for (const { cmd } of done) {
    if (!runnable(cmd)) continue;
    const url = cmd.match(/^git clone (https:\/\/\S+)$/);
    if (url) {
      // The clone needs the public repository; this checkout stands in for it.
      assert.ok(section("Manual checks").join("\n").includes(cmd), `"Manual checks" lists the clone from GitHub: ${cmd}`);
      run(`git clone "${ROOT}" ${basename(url[1])}`, work, environment);
      continue;
    }
    if (cmd.includes("install-guard.mjs")) {
      // Never reach a real home folder: the dry run must name the temp one first.
      const out = run(cmd.replace(/\s--(apply|remove)\b/, ""), work, environment);
      assert.ok(out.includes(`Config folder: ${resolve(config)} (from CLAUDE_CONFIG_DIR)`), out);
    }
    run(cmd, work, environment);
  }
  const settings = readFileSync(join(config, "settings.json"), "utf8");
  assert.ok(settings.includes("lessons-register"), settings);
  assert.ok(existsSync(join(config, "hooks", "lessons-register", "guard-instructions.mjs")));
});

test("AC-07.3: the guide is under 650 words", () => {
  const words = readFileSync(join(ROOT, GUIDE), "utf8").split(/\s+/).filter(Boolean).length;
  assert.ok(words < 650, `${GUIDE} has ${words} words`);
});

test("AC-07.4: every local link and repository path in README.md and docs/*.md exists", () => {
  const files = ["README.md", ...readdirSync(join(ROOT, "docs")).filter((name) => name.endsWith(".md")).map((name) => `docs/${name}`)];
  const missing = [];
  for (const file of files) {
    const text = readFileSync(join(ROOT, file), "utf8");
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      if (!existsSync(resolve(ROOT, dirname(file), decodeURI(target.split("#")[0])))) missing.push(`${file}: ${target}`);
    }
    // Cited paths only: docs/ and .claude/ paths in the docs are often an adopter's example.
    for (const [, target] of text.matchAll(/`((?:docs\/research|docs\/decisions|kit|specs|evals|harness|hillclimb|scripts)\/[^`\s*<>{}]*)`/g)) {
      if (!existsSync(join(ROOT, target))) missing.push(`${file}: ${target}`);
    }
  }
  assert.deepEqual(missing, []);
});
