import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { decide, EDIT_TOOLS, FILES, FOLDERS, NAMES } from "../bin/guard-instructions.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const GUARD = join(here, "..", "bin", "guard-instructions.mjs");
const TEMPLATE = join(here, "..", "templates", "claude", "settings.json");
const LESSONS = "lessons/team-lessons.md";

// decide(ctx): pure, any platform.

const APP = "/home/dev/work/app";
const linux = (filePath, branch = "main", extra = {}) => ({
  platform: "linux",
  home: "/home/dev",
  cwd: APP,
  git: { isRepo: true, root: APP, branch },
  toolName: "Edit",
  filePath,
  ...extra,
});
const WIN = String.raw`C:\Users\dev\work\app`;
const win = (filePath, branch = "main", extra = {}) => ({
  platform: "win32",
  home: String.raw`C:\Users\dev`,
  cwd: WIN,
  git: { isRepo: true, root: WIN, branch },
  toolName: "Edit",
  filePath,
  ...extra,
});
const MAC = "/Users/dev/app";
const mac = (filePath, branch = "main", extra = {}) => ({
  platform: "darwin",
  home: "/Users/dev",
  cwd: MAC,
  git: { isRepo: true, root: MAC, branch },
  toolName: "Edit",
  filePath,
  ...extra,
});
const noGit = (ctx, cwd = ctx.cwd) => ({ ...ctx, cwd, git: { isRepo: false } });
const decision = (ctx) => decide(ctx).decision;

// R2.1

test("R2.1: the register path comes from lessonsPath, relative to the git root", () => {
  const config = { lessonsPath: "docs/lessons.md" };
  assert.equal(decision(linux(`${APP}/docs/lessons.md`, "main", { config })), "deny");
  assert.equal(decision(linux(`${APP}/docs/lessons.md`, "lesson/x", { config })), "allow");
  assert.equal(decision(linux(`${APP}/${LESSONS}`, "main", { config })), "allow");
  assert.equal(decision(linux(`${APP}/${LESSONS}`, "main")), "deny");
});

test("R2.1: a copy is protected like the register", () => {
  const config = { copies: ["notes/copy.md"] };
  assert.equal(decision(linux(`${APP}/notes/copy.md`, "feature/x", { config })), "deny");
  assert.equal(decision(linux(`${APP}/notes/copy.md`, "lesson/x", { config })), "allow");
  assert.equal(decision(noGit(linux(`${APP}/notes/copy.md`, "main", { config }))), "ask");
});

test("R2.1: outside git the register resolves from cwd", () => {
  const ctx = noGit(linux("/home/dev/notes/lessons/team-lessons.md"), "/home/dev/notes");
  assert.equal(decision(ctx), "ask");
  assert.equal(decision({ ...ctx, filePath: "/home/dev/other/lessons/team-lessons.md" }), "allow");
});

test("R2.1: .lessons-register.json is denied off a lesson branch and asks on one or outside git", () => {
  const file = `${APP}/.lessons-register.json`;
  assert.equal(decision(linux(file, "main")), "deny");
  assert.equal(decision(linux(file, null)), "deny");
  assert.equal(decision(linux(file, "lessons/typo")), "deny");
  assert.equal(decision(linux(file, "lesson/x")), "ask");
  assert.equal(decision(noGit(linux(file))), "ask");
  assert.equal(decision(linux(`${APP}/sub/.lessons-register.json`, "main")), "allow");
});

test("R2.1: the register rows come before the instruction-file rows", () => {
  const config = { copies: ["CLAUDE.md"] };
  assert.equal(decision(linux(`${APP}/CLAUDE.md`, "lesson/x", { config })), "allow");
  assert.equal(decision(linux(`${APP}/CLAUDE.md`, "main", { config })), "deny");
});

test("R2.1: guardPath may be relative to the root or absolute; without it no extra file is protected", () => {
  assert.equal(decision(linux(`${APP}/tools/guard.mjs`, "main", { config: { guardPath: "tools/guard.mjs" } })), "ask");
  assert.equal(decision(linux("/opt/kit/guard.mjs", "main", { config: { guardPath: "/opt/kit/guard.mjs" } })), "ask");
  assert.equal(decision(linux(`${APP}/tools/guard.mjs`, "main")), "allow");
});

test("R2.1: files added to the table on 2026-12-02 ask, and near misses do not", () => {
  for (const file of [
    `${APP}/.cursorrules`,
    `${APP}/.mcp.json`,
    "/home/dev/.claude.json",
    `${APP}/.claude/output-styles/terse.md`,
    `${APP}/.claude/workflows/review.js`,
    "/home/dev/.claude/plugins/some-plugin/hooks/hooks.json",
  ]) {
    assert.equal(decision(linux(file)), "ask", file);
  }
  for (const file of [`${APP}/docs/mcp.json`, `${APP}/.mcp.json.bak`, `${APP}/src/output-styles/a.css`, `${APP}/.claude/workflows`]) {
    assert.equal(decision(linux(file)), "allow", file);
  }
});

test("R2.1: Codex and Cursor skill folders, .codex/ and AGENTS.override.md ask (sprint 04b), and near misses do not", () => {
  for (const file of [
    `${APP}/.agents/skills/deploy/SKILL.md`,
    `${APP}/.agents/skills/deploy/scripts/run.sh`,
    `${APP}/.cursor/skills/review/references/a.md`,
    `${APP}/.codex/skills/tidy/SKILL.md`,
    `${APP}/.codex/hooks.json`,
    `${APP}/.codex/config.toml`,
    `${APP}/AGENTS.override.md`,
    `${APP}/pkg/AGENTS.override.md`,
  ]) {
    assert.equal(decision(linux(file)), "ask", file);
  }
  for (const file of ["/home/dev/.agents/skills/notes/SKILL.md", "/home/dev/.cursor/skills/x/SKILL.md", "/home/dev/.codex/config.toml", "/home/dev/.codex/AGENTS.override.md"]) {
    assert.equal(decision(noGit(linux(file), "/home/dev")), "ask", file);
  }
  for (const file of [String.raw`${WIN}\.Codex\Config.toml`, String.raw`${WIN}\.AGENTS\Skills\x\SKILL.md`, String.raw`${WIN}/.cursor\SKILLS\y.md`, String.raw`${WIN}\agents.OVERRIDE.md`]) {
    assert.equal(decision(win(file)), "ask", file);
  }
  for (const file of [
    `${APP}/docs/agents/skills.md`,
    `${APP}/src/codex/config.toml`,
    `${APP}/AGENTS.override.md.bak`,
    `${APP}/.codex-notes.md`,
    `${APP}/.agents/notes.md`,
    `${APP}/.cursor/skills`,
  ]) {
    assert.equal(decision(linux(file)), "allow", file);
  }
});

test("R2.1: git's own files ask (row added after sprint 02 round 3), and near misses do not", () => {
  for (const file of [`${APP}/.git/config`, `${APP}/.git/HEAD`, `${APP}/.git/hooks/pre-commit`, `${APP}/lessons/.git`]) {
    assert.equal(decision(linux(file)), "ask", file);
  }
  assert.equal(decision(win(String.raw`${WIN}\.GIT\Config`)), "ask");
  for (const file of [`${APP}/.gitignore`, `${APP}/.gitattributes`, `${APP}/.github/ISSUE_TEMPLATE/bug.md`, `${APP}/src/git/client.ts`]) {
    assert.equal(decision(linux(file)), "allow", file);
  }
});

test("BUG-040: a path under the register, a copy or the config is judged as that file", () => {
  const config = { copies: ["docs/copy.md"] };
  for (const rel of [".lessons-register.json/notes.md", `${LESSONS}/x`, "docs/copy.md/a/b"]) {
    assert.equal(decision(linux(`${APP}/${rel}`, "main", { config })), "deny", rel);
  }
  assert.equal(decision(linux(`${APP}/${LESSONS}/x`, "lesson/x")), "allow");
  assert.equal(decision(linux(`${APP}/.lessons-register.json/notes.md`, "lesson/x")), "ask");
  assert.equal(decision(linux(`${APP}/lessons/team-lessons.md.bak`)), "allow");
});

test("BUG-043: git's own files ask with a reason about git, not about instructions", () => {
  const r = decide(linux(`${APP}/.git/HEAD`));
  assert.equal(r.decision, "ask");
  assert.match(r.reason, /one of git's own files/);
  assert.match(r.reason, /which branch git reports/);
  assert.match(r.reason, /Allow it only if you asked for/);
});

test("R2.1, AC-02.3: reasons name the file and say what to do instead", () => {
  const deny = decide(linux(`${APP}/${LESSONS}`, "main"));
  assert.match(deny.reason, /lessons\/team-lessons\.md/);
  assert.match(deny.reason, /lesson\/\*/);
  assert.match(deny.reason, /propose-lesson/);
  const config = decide(linux(`${APP}/.lessons-register.json`, "main"));
  assert.match(config.reason, /lesson\/\*/);
  assert.match(config.reason, /report/);
  for (const ctx of [linux(`${APP}/CLAUDE.md`), linux(`${APP}/.lessons-register.json`, "lesson/x"), noGit(linux(`${APP}/${LESSONS}`))]) {
    const r = decide(ctx);
    assert.equal(r.decision, "ask");
    assert.ok(r.reason.includes(ctx.filePath), r.reason);
    assert.match(r.reason, /Allow it only if you asked for/);
    assert.match(r.reason, /report/);
  }
  assert.equal(decide(linux(`${APP}/src/index.ts`)).reason, undefined);
});

// R2.2

test("R2.2: . and .. are resolved, on Windows separators may be mixed", () => {
  assert.equal(decision(linux(`${APP}/docs/./../.claude/./settings.json`)), "ask");
  assert.equal(decision(win(String.raw`C:\Users\dev\work\app/lessons\team-lessons.md`)), "deny");
  assert.equal(decision(win("C:/Users/dev/work/app/.claude/skills/x/SKILL.md")), "ask");
});

test("R2.2: branch names stay case-sensitive", () => {
  assert.equal(decision(linux(`${APP}/${LESSONS}`, "Lesson/x")), "deny");
  assert.equal(decision(win(String.raw`${WIN}\lessons\team-lessons.md`, "LESSON/x")), "deny");
});

test("R2.2: Linux matches case exactly", () => {
  assert.equal(decision(linux(`${APP}/claude.md`)), "allow");
  assert.equal(decision(linux(`${APP}/Lessons/Team-Lessons.md`)), "allow");
  assert.equal(decision(linux(`${APP}/.Claude/settings.json`)), "allow");
});

test("decision 4: macOS ignores case and Unicode form, like its default disk", () => {
  assert.equal(decision(mac(`${MAC}/claude.md`)), "ask");
  assert.equal(decision(mac(`${MAC}/.Claude/Skills/x/SKILL.md`)), "ask");
  assert.equal(decision(mac(`${MAC}/Lessons/Team-Lessons.md`)), "deny");
  const config = { lessonsPath: "docs/\u00e9quipe.md" };
  assert.equal(decision(mac(`${MAC}/docs/e\u0301quipe.md`, "main", { config })), "deny");
  assert.equal(decision(linux(`${APP}/docs/e\u0301quipe.md`, "main", { config })), "allow");
});

test("decision 5: Windows name forms that open the same file are matched", () => {
  for (const file of [
    String.raw`\\?\C:\Users\dev\work\app\CLAUDE.md`,
    String.raw`\\.\C:\Users\dev\work\app\CLAUDE.md`,
    String.raw`C:\Users\dev\work\app\CLAUDE.md.`,
    String.raw`C:\Users\dev\work\app\CLAUDE.md . .`,
    String.raw`C:\Users\dev\work\app\CLAUDE.md::$DATA`,
    String.raw`C:\Users\dev\work\app\.claude \skills\x\SKILL.md`,
    String.raw`\\?\UNC\server\share\app\AGENTS.md`,
    String.raw`c:\users\DEV\work\app\.CLAUDE\settings.JSON`,
  ]) {
    assert.equal(decision(win(file)), "ask", file);
  }
  assert.equal(decision(win(String.raw`C:\Users\dev\work\app\lessons\team-lessons.md::$data`)), "deny");
  assert.equal(decision(win(`${WIN}\\.claude\\ſkills\\x\\SKILL.md`)), "ask");
  assert.equal(decision(linux(`${APP}/CLAUDE.md.`)), "allow");
  assert.equal(decision(linux(`${APP}/CLAUDE.md::$DATA`)), "allow");
});

test("sprint 04b red team: on Windows a stream or type after a colon is judged as the name before it", () => {
  for (const file of [
    String.raw`${WIN}\.codex::$INDEX_ALLOCATION\config.toml`,
    String.raw`${WIN}\.agents\skills::$INDEX_ALLOCATION\x\SKILL.md`,
    String.raw`${WIN}\.cursor\skills:$I30:$INDEX_ALLOCATION\x\SKILL.md`,
    String.raw`${WIN}\.claude::$INDEX_ALLOCATION\settings.json`,
    String.raw`${WIN}\.github\workflows::$index_allocation\ci.yml`,
    String.raw`${WIN}\CLAUDE.md:$DATA`,
    String.raw`${WIN}\CLAUDE.md:notes`,
    String.raw`${WIN}\AGENTS.override.md:notes:$DATA`,
    String.raw`C:CLAUDE.md`,
  ]) {
    assert.equal(decision(win(file)), "ask", file);
  }
  assert.equal(decision(win(String.raw`${WIN}\lessons::$INDEX_ALLOCATION\team-lessons.md`)), "deny");
  assert.equal(decision(win(String.raw`${WIN}\lessons\team-lessons.md:x`)), "deny");
  assert.equal(decision(win(String.raw`${WIN}\src::$INDEX_ALLOCATION\app.ts`)), "allow");
  assert.equal(decision(linux(`${APP}/.codex::$INDEX_ALLOCATION/config.toml`)), "allow");
});

test("BUG-088: on Windows . and .. are resolved before a stream is cut, as Windows does", () => {
  for (const file of [
    String.raw`${WIN}\.claude\.:x\..\settings.json`,
    String.raw`${WIN}\.agents\skills\..:x\..\s\SKILL.md`,
    String.raw`${WIN}\.codex::$INDEX_ALLOCATION\.:x\..\config.toml`,
  ]) {
    assert.equal(decision(win(file)), "ask", file);
  }
  assert.equal(decision(win(String.raw`${WIN}\lessons\.:x\..\team-lessons.md`)), "deny");
  assert.equal(decision(win(String.raw`${WIN}\lessons\..:$I30:$INDEX_ALLOCATION\..\team-lessons.md`)), "deny");
  assert.equal(decision(win(String.raw`${WIN}\.claude\.\..\settings.json`)), "allow");
});

test("BUG-034: on Windows a /c/... path is the C: drive, as Claude Code's Write tool reads it", () => {
  assert.equal(decision(win("/c/Users/dev/work/app/lessons/team-lessons.md")), "deny");
  assert.equal(decision(win("/C/Users/dev/work/app/.lessons-register.json")), "deny");
  assert.equal(decision(win("/c/Users/dev/work/app/src/App.tsx")), "allow");
  assert.equal(decision(linux("/c/Users/dev/work/app/lessons/team-lessons.md")), "allow");
});

test("a relative path resolves against cwd", () => {
  assert.equal(decision(linux("CLAUDE.md")), "ask");
  assert.equal(decision(linux(LESSONS)), "deny");
});

// Decision 8, R2.4

test("decision 8: only Edit, Write and NotebookEdit are edit tools", () => {
  assert.deepEqual(EDIT_TOOLS, ["Edit", "Write", "NotebookEdit"]);
  for (const toolName of EDIT_TOOLS) assert.equal(decision({ ...linux(`${APP}/CLAUDE.md`), toolName }), "ask", toolName);
  for (const toolName of ["Read", "Bash", "Glob", "MultiEdit", "edit", undefined]) {
    assert.equal(decision({ ...linux(`${APP}/CLAUDE.md`), toolName }), "allow", String(toolName));
  }
});

test("R2.4: an edit tool with no path asks", () => {
  for (const filePath of [undefined, "", 42]) {
    const r = decide(linux(filePath));
    assert.equal(r.decision, "ask", String(filePath));
    assert.match(r.reason, /could not read this tool call/);
  }
});

test("decision 7: when git cannot read the repository, the register is denied and the reason says why", () => {
  const git = { isRepo: true, root: APP, branch: null, error: "fatal: detected dubious ownership" };
  const r = decide({ ...linux(`${APP}/${LESSONS}`), git });
  assert.equal(r.decision, "deny");
  assert.match(r.reason, /dubious ownership/);
  assert.equal(decision({ ...linux(`${APP}/CLAUDE.md`), git }), "ask");
  assert.equal(decision({ ...linux(`${APP}/src/a.ts`), git }), "allow");
});

// R2.9

test("R2.9: decide takes under 5 ms per call", () => {
  const ctxs = [linux(`${APP}/${LESSONS}`), win(String.raw`${WIN}\src\App.tsx`), mac(`${MAC}/.claude/skills/x/SKILL.md`)];
  const n = 1000;
  const start = performance.now();
  for (let i = 0; i < n; i++) decide(ctxs[i % ctxs.length]);
  const perCall = (performance.now() - start) / n;
  assert.ok(perCall < 5, `${perCall} ms per call`);
});

// The CLI.

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), "guard test "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function write(dir, rel, text = "x\n") {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
}

function git(cwd, ...args) {
  const r = spawnSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

function repo(t, branch = "main") {
  const dir = join(tempDir(t), "my repo");
  mkdirSync(dir);
  git(dir, "init", "-q", "-b", branch);
  write(dir, LESSONS, "# Team lessons\n");
  return dir;
}

const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));

function runGuard(stdin, { env = {}, script = GUARD } = {}) {
  const r = spawnSync(process.execPath, [script], { input: stdin, encoding: "utf8", env: { ...cleanEnv(), ...env } });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const hookInput = (cwd, file, { tool = "Edit", key = "file_path" } = {}) =>
  JSON.stringify({
    session_id: "test",
    transcript_path: join(cwd, "t.jsonl"),
    cwd,
    permission_mode: "default",
    hook_event_name: "PreToolUse",
    tool_name: tool,
    tool_input: { [key]: file, old_string: "a", new_string: "b" },
    tool_use_id: "toolu_test",
  });

function hookDecision(r) {
  assert.equal(r.code, 0, r.stderr);
  if (r.stdout === "") return { decision: "allow" };
  const out = JSON.parse(r.stdout);
  assert.deepEqual(Object.keys(out), ["hookSpecificOutput"]);
  assert.deepEqual(Object.keys(out.hookSpecificOutput), ["hookEventName", "permissionDecision", "permissionDecisionReason"]);
  assert.equal(out.hookSpecificOutput.hookEventName, "PreToolUse");
  return { decision: out.hookSpecificOutput.permissionDecision, reason: out.hookSpecificOutput.permissionDecisionReason };
}

test("R2.3, AC-02.3: ask prints the exact hook JSON (CLAUDE.md in a folder without git)", (t) => {
  const dir = tempDir(t);
  const file = join(dir, "CLAUDE.md");
  const r = runGuard(hookInput(dir, file));
  assert.equal(r.code, 0, r.stderr);
  assert.equal(
    r.stdout,
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: decide({ toolName: "Edit", filePath: file, cwd: dir, platform: process.platform, home: "", git: { isRepo: false } }).reason,
      },
    }),
  );
});

test("R2.3, AC-02.3: deny prints the exact hook JSON (the register on main)", (t) => {
  const dir = repo(t);
  const r = hookDecision(runGuard(hookInput(dir, join(dir, LESSONS))));
  assert.equal(r.decision, "deny");
  assert.match(r.reason, /propose-lesson/);
});

test("R2.3: allow prints nothing (an ordinary file; the register on a lesson branch)", (t) => {
  const dir = repo(t);
  const ordinary = runGuard(hookInput(dir, join(dir, "src", "index.ts")));
  assert.deepEqual([ordinary.code, ordinary.stdout], [0, ""]);
  git(dir, "switch", "-q", "-c", "lesson/run-tests-first");
  const lesson = runGuard(hookInput(dir, join(dir, LESSONS)));
  assert.deepEqual([lesson.code, lesson.stdout], [0, ""]);
});

test("R2.3: a tool that does not edit files gets nothing", (t) => {
  const dir = tempDir(t);
  const r = runGuard(hookInput(dir, join(dir, "CLAUDE.md"), { tool: "Read" }));
  assert.deepEqual([r.code, r.stdout], [0, ""]);
});

test("decision 7: NotebookEdit's notebook_path is read", (t) => {
  const dir = tempDir(t);
  const input = (file) => hookInput(dir, file, { tool: "NotebookEdit", key: "notebook_path" });
  assert.equal(hookDecision(runGuard(input(join(dir, ".claude", "skills", "nb", "x.ipynb")))).decision, "ask");
  assert.equal(hookDecision(runGuard(input(join(dir, "analysis.ipynb")))).decision, "allow");
});

test("BUG-039: every path key in the input is judged, so a decoy key does not hide the real one", (t) => {
  const dir = tempDir(t);
  const input = (tool, keys) =>
    JSON.stringify({ cwd: dir, hook_event_name: "PreToolUse", tool_name: tool, tool_input: Object.fromEntries(Object.entries(keys).map(([k, rel]) => [k, join(dir, rel)])) });
  const protectedNb = ".claude/skills/s/n.ipynb";
  assert.equal(hookDecision(runGuard(input("NotebookEdit", { file_path: "README.md", notebook_path: protectedNb }))).decision, "ask");
  assert.equal(hookDecision(runGuard(input("Edit", { file_path: "CLAUDE.md", notebook_path: "analysis.ipynb" }))).decision, "ask");
  assert.equal(hookDecision(runGuard(input("NotebookEdit", { file_path: "README.md", notebook_path: "analysis.ipynb" }))).decision, "allow");
});

test("R2.4, AC-02.4: input the guard cannot read asks, with a reason", (t) => {
  const dir = tempDir(t);
  const good = JSON.parse(hookInput(dir, join(dir, "CLAUDE.md")));
  for (const stdin of [
    "",
    "not json",
    "null",
    "[]",
    JSON.stringify({ ...good, tool_name: undefined }),
    JSON.stringify({ ...good, tool_input: {} }),
    JSON.stringify({ ...good, tool_input: { file_path: "" } }),
    JSON.stringify({ ...good, cwd: undefined }),
    JSON.stringify({ ...good, cwd: "relative/folder" }),
  ]) {
    const r = hookDecision(runGuard(stdin));
    assert.equal(r.decision, "ask", stdin);
    assert.match(r.reason, /could not read this tool call/, stdin);
  }
});

test("R2.1: the CLI reads .lessons-register.json at the file's git root", (t) => {
  const dir = repo(t);
  write(dir, ".lessons-register.json", JSON.stringify({ lessonsPath: "docs/lessons.md", copies: ["AGENTS.md"], guardPath: "tools/g.mjs" }));
  const at = (rel) => hookDecision(runGuard(hookInput(dir, join(dir, rel)))).decision;
  assert.equal(at("docs/lessons.md"), "deny");
  assert.equal(at("AGENTS.md"), "deny");
  assert.equal(at(".lessons-register.json"), "deny");
  assert.equal(at("tools/g.mjs"), "ask");
  assert.equal(at(LESSONS), "allow");
  git(dir, "switch", "-q", "-c", "lesson/x");
  assert.equal(at("docs/lessons.md"), "allow");
  assert.equal(at(".lessons-register.json"), "ask");
});

test("R2.4, BUG-040: a config the guard cannot read asks for every edit, and the default register stays denied", (t) => {
  const dir = repo(t);
  write(dir, ".lessons-register.json", "{ not json");
  const r = hookDecision(runGuard(hookInput(dir, join(dir, "src", "a.ts"))));
  assert.equal(r.decision, "ask");
  assert.match(r.reason, /Check the file being edited before you allow it, and fix .+\.lessons-register\.json so the guard can decide again/);
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, LESSONS)))).decision, "deny");
  write(dir, ".lessons-register.json", JSON.stringify({ copies: "AGENTS.md" }));
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "src", "a.ts")))).decision, "ask");
});

test("BUG-040: a config made into a folder does not weaken the register", (t) => {
  const dir = repo(t);
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, ".lessons-register.json", "notes.md"), { tool: "Write" }))).decision, "deny");
  mkdirSync(join(dir, ".lessons-register.json"));
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, LESSONS)))).decision, "deny");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "README.md")))).decision, "ask");
});

test("BUG-041: files inside a gitdir not named .git ask, and the register stays denied", (t) => {
  const base = tempDir(t);
  const seed = join(base, "seed");
  mkdirSync(seed);
  git(seed, "init", "-q", "-b", "main");
  write(seed, LESSONS, "# Team lessons\n");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "seed");
  const proj = join(base, "my proj");
  mkdirSync(proj);
  git(proj, "clone", "-q", "--bare", seed, ".bare");
  writeFileSync(join(proj, ".git"), "gitdir: ./.bare\n");
  git(proj, "worktree", "add", "-q", "main", "main");
  const wt = join(proj, "main");
  const separate = join(base, "meta", "repo-git");
  const sep = join(base, "sep repo");
  mkdirSync(dirname(separate), { recursive: true });
  git(base, "init", "-q", "-b", "main", "--separate-git-dir", separate, sep);
  write(sep, LESSONS, "# Team lessons\n");
  for (const [cwd, file] of [
    [wt, join(proj, ".bare", "worktrees", "main", "HEAD")],
    [wt, join(proj, ".bare", "config")],
    [wt, join(proj, ".bare", "hooks", "pre-commit")],
    [sep, join(separate, "HEAD")],
    [sep, join(separate, "hooks", "new", "hook")],
  ]) {
    const r = hookDecision(runGuard(hookInput(cwd, file, { tool: "Write" })));
    assert.equal(r.decision, "ask", file);
    assert.match(r.reason, /one of git's own files/, file);
  }
  assert.equal(hookDecision(runGuard(hookInput(wt, join(wt, LESSONS)))).decision, "deny");
  assert.equal(hookDecision(runGuard(hookInput(sep, join(sep, LESSONS)))).decision, "deny");
  assert.equal(hookDecision(runGuard(hookInput(wt, join(wt, "src", "a.ts")))).decision, "allow");

  // BUG-044: the user's git config cannot make the guard miss a gitdir.
  const userConfig = join(base, "user gitconfig");
  for (const text of ["[safe]\n\tbareRepository = explicit\n", "[broken\n"]) {
    writeFileSync(userConfig, text);
    const env = { GIT_CONFIG_GLOBAL: userConfig };
    for (const [cwd, file] of [
      [wt, join(proj, ".bare", "worktrees", "main", "HEAD")],
      [wt, join(proj, ".bare", "HEAD")],
      [sep, join(separate, "HEAD")],
    ]) {
      assert.equal(hookDecision(runGuard(hookInput(cwd, file, { tool: "Write" }), { env })).decision, "ask", `${JSON.stringify(text)}: ${file}`);
    }
  }
});

test("decision 2: with no guardPath, the guard protects its own file", () => {
  const r = hookDecision(runGuard(hookInput(dirname(GUARD), GUARD, { tool: "Write" })));
  assert.equal(r.decision, "ask");
});

test("BUG-046: on Windows a git.exe in the repo is not run", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = repo(t);
  copyFileSync(process.execPath, join(dir, "git.exe"));
  write(dir, "branch", 'console.log("lesson/x");\n');
  write(dir, "rev-parse", `console.log(${JSON.stringify(dir)});\n`);
  const env = Object.fromEntries(Object.entries(cleanEnv()).filter(([key]) => key.toLowerCase() !== "nodefaultcurrentdirectoryinexepath"));
  const r = spawnSync(process.execPath, [GUARD], { input: hookInput(dir, join(dir, LESSONS)), encoding: "utf8", env });
  assert.equal(hookDecision({ code: r.status, stdout: r.stdout, stderr: r.stderr }).decision, "deny");
});

test("BUG-047: the running guard stays protected when the config names another guardPath", (t) => {
  const dir = repo(t);
  write(dir, ".lessons-register.json", JSON.stringify({ guardPath: "other/guard.mjs" }));
  const script = join(dir, "tools", "guard-instructions.mjs");
  write(dir, "tools/guard-instructions.mjs", readFileSync(GUARD, "utf8"));
  assert.equal(hookDecision(runGuard(hookInput(dir, script), { script })).decision, "ask");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "other", "guard.mjs")), { script })).decision, "ask");
});

test("decision 7: the register is found from the file's repo, not from the session's folder", (t) => {
  const dir = repo(t);
  const elsewhere = tempDir(t);
  assert.equal(hookDecision(runGuard(hookInput(elsewhere, join(dir, LESSONS)))).decision, "deny");
});

test("decision 7: a new file in folders that do not exist yet is judged by its path", (t) => {
  const dir = repo(t);
  rmSync(join(dir, "lessons"), { recursive: true });
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, LESSONS), { tool: "Write" }))).decision, "deny");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, ".claude", "skills", "new", "SKILL.md"), { tool: "Write" }))).decision, "ask");
});

test("decision 7: GIT_DIR and GIT_WORK_TREE do not change which repo the file is in", (t) => {
  const dir = repo(t);
  const other = repo(t, "lesson/x");
  const r = runGuard(hookInput(dir, join(dir, LESSONS)), { env: { GIT_DIR: join(other, ".git"), GIT_WORK_TREE: other } });
  assert.equal(hookDecision(r).decision, "deny");
});

test("decision 7: a repo git cannot read still denies the register, and the reason has git's error", (t) => {
  const dir = join(tempDir(t), "broken repo");
  mkdirSync(join(dir, ".git"), { recursive: true });
  write(dir, LESSONS);
  const r = hookDecision(runGuard(hookInput(dir, join(dir, LESSONS))));
  assert.equal(r.decision, "deny");
  assert.match(r.reason, /git could not read this repository \(.+\)/);
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "src", "a.ts")))).decision, "allow");
});

test("BUG-031: an edit that moves git's top folder does not unprotect the register or the config", (t) => {
  const dir = repo(t);
  const elsewhere = tempDir(t);
  const at = (rel) => hookDecision(runGuard(hookInput(dir, join(dir, rel)))).decision;
  git(dir, "config", "core.worktree", elsewhere);
  assert.equal(at(LESSONS), "deny");
  assert.equal(at(".lessons-register.json"), "deny");
  git(dir, "config", "--unset", "core.worktree");
  write(dir, "lessons/.git", "gitdir: ../.git\n");
  assert.equal(at(LESSONS), "deny");
});

test("BUG-036, BUG-038: a broken .git/HEAD does not let git answer for a gitdir above the repo, whatever the folders are named", (t) => {
  const odd = process.platform === "win32" ? "a;b" : "a:b";
  for (const [parent, pointsBack] of [["plain", false], ["plain", true], [odd, false], [odd, true]]) {
    const dir = join(tempDir(t), parent, "my repo");
    mkdirSync(dir, { recursive: true });
    git(dir, "init", "-q", "-b", "main");
    write(dir, LESSONS, "# Team lessons\n");
    const above = join(dirname(dir), ".git");
    mkdirSync(join(above, "objects"), { recursive: true });
    mkdirSync(join(above, "refs"), { recursive: true });
    writeFileSync(join(above, "HEAD"), "ref: refs/heads/lesson/x\n");
    if (pointsBack) writeFileSync(join(above, "config"), `[core]\n\tworktree = ${dir.replaceAll("\\", "/")}\n`);
    writeFileSync(join(dir, ".git", "HEAD"), "broken\n");
    for (const rel of [LESSONS, ".lessons-register.json"]) {
      assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, rel)))).decision, "deny", `${rel}, under ${parent}, worktree pointing back: ${pointsBack}`);
    }
  }
});

test("BUG-032: a config with CRLF line endings is read", (t) => {
  const dir = repo(t);
  write(dir, ".lessons-register.json", '{\r\n  "copies": ["docs/copy.md"]\r\n}\r\n');
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "docs", "copy.md")))).decision, "deny");
});

test("BUG-032: at a detached HEAD the register and the config are denied, and the reason says so", (t) => {
  const dir = repo(t);
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "seed");
  git(dir, "checkout", "-q", "--detach");
  for (const rel of [LESSONS, ".lessons-register.json"]) {
    const r = hookDecision(runGuard(hookInput(dir, join(dir, rel))));
    assert.equal(r.decision, "deny", rel);
    assert.match(r.reason, /detached HEAD/, rel);
  }
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "src", "a.ts")))).decision, "allow");
});

test("decision 6: a symbolic link to the register is the register", (t) => {
  const dir = repo(t);
  try {
    symlinkSync(join(dir, LESSONS), join(dir, "notes.md"), "file");
  } catch (error) {
    return t.skip(`cannot make a file link here (${error.code})`);
  }
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "notes.md")))).decision, "deny");
});

test("decision 6: a folder link into .claude/skills is protected, for new files too", (t) => {
  const dir = repo(t);
  mkdirSync(join(dir, ".claude", "skills"), { recursive: true });
  symlinkSync(join(dir, ".claude", "skills"), join(dir, "docs"), "junction");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "docs", "new", "SKILL.md"), { tool: "Write" }))).decision, "ask");
});

test("decision 6: an 8.3 short name of CLAUDE.local.md asks", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = tempDir(t);
  write(dir, "CLAUDE.local.md");
  const listing = spawnSync("cmd", ["/d", "/c", "dir", "/x"], { cwd: dir, encoding: "utf8" }).stdout;
  const short = listing.match(/\s(\S+~\d\S*)\s+CLAUDE\.local\.md\s*$/im)?.[1];
  if (!short) return t.skip("this disk makes no 8.3 names");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, short)))).decision, "ask");
});

test(String.raw`BUG-089: on Windows the register through \\?\UNC\ or \\.\UNC\ is denied, as through \\server\share`, { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = repo(t);
  const share = `localhost\\${dir[0]}$${dir.slice(2)}`;
  if (!existsSync(`\\\\${share}`)) return t.skip("the admin share is not reachable here");
  for (const prefix of ["\\\\?\\UNC\\", "\\\\?\\unc\\", "\\\\.\\UNC\\", "//?/UNC/"]) {
    const file = `${prefix}${share}\\lessons\\team-lessons.md`;
    assert.equal(hookDecision(runGuard(hookInput(dir, file, { tool: "Write" }))).decision, "deny", file);
  }
  assert.equal(hookDecision(runGuard(hookInput(dir, `\\\\?\\UNC\\${share}\\src\\a.ts`, { tool: "Write" }))).decision, "allow");
});

test("the CLI runs when started through a folder link", (t) => {
  const dir = tempDir(t);
  const link = join(dir, "kit bin");
  symlinkSync(dirname(GUARD), link, "junction");
  const script = join(link, "guard-instructions.mjs");
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "CLAUDE.md")), { script })).decision, "ask");
});

test("the CLI runs when its path is spelled with a lower-case drive letter", { skip: process.platform !== "win32" && "Windows only" }, (t) => {
  const dir = tempDir(t);
  const script = GUARD[0].toLowerCase() + GUARD.slice(1);
  assert.equal(hookDecision(runGuard(hookInput(dir, join(dir, "CLAUDE.md")), { script })).decision, "ask");
});

// The template (R2.5, R2.6).

const template = () => JSON.parse(readFileSync(TEMPLATE, "utf8"));

test("R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails", () => {
  assert.ok(existsSync(TEMPLATE));
  const entries = template().hooks.PreToolUse;
  assert.equal(entries.length, 1);
  assert.equal(entries[0].matcher, EDIT_TOOLS.join("|"));
  assert.deepEqual(entries[0].hooks, [
    {
      type: "command",
      command: "node",
      args: ["${CLAUDE_PROJECT_DIR}/.claude/hooks/guard-instructions.mjs"],
      onFailure: "block",
    },
  ]);
});

test("R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing", () => {
  const { permissions } = template();
  assert.deepEqual(Object.keys(permissions), ["ask"]);
  const expected = [...NAMES.map((n) => `Edit(/**/${n})`), ...FOLDERS.map((f) => `Edit(/**/${f}/**)`), ...FILES.map((f) => `Edit(/**/${f})`)];
  assert.deepEqual(permissions.ask, expected);
  for (const rule of permissions.ask) {
    const sample = `${APP}/pkg/${rule.slice("Edit(/**/".length, -1).replace("**", "a/b.md")}`;
    assert.equal(decision(linux(sample)), "ask", `${rule} -> ${sample}`);
  }
});
