#!/usr/bin/env node
// Guard hook. A Claude Code PreToolUse hook on Edit, Write and NotebookEdit.
// It asks a person before an edit to a file that coding agents load as instructions
// or settings, and denies an edit to the lessons register, one of its copies or
// .lessons-register.json off a lesson/* branch. It works in any folder, git or not.
//
// decide(ctx) is pure, so it can be tested for any platform. Run as a script, the
// file reads the hook input on stdin, looks up git and the config, and prints the
// hook output: JSON for ask and deny, nothing for allow. The kit never prints
// "allow", which would skip the permission prompt. Input it cannot read gets "ask".

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EDIT_TOOLS = ["Edit", "Write", "NotebookEdit"];
// Loaded as instructions or settings wherever they are.
export const NAMES = ["CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", "AGENTS.override.md", ".cursorrules", ".mcp.json", ".claude.json", ".git"];
// Every file under these folders, wherever the folder is.
export const FOLDERS = [
  ".git",
  ".claude/skills",
  ".claude/agents",
  ".claude/commands",
  ".claude/rules",
  ".claude/hooks",
  ".claude/output-styles",
  ".claude/workflows",
  ".claude/plugins",
  ".cursor/rules",
  ".cursor/skills",
  ".agents/skills",
  ".codex",
  ".github/workflows",
];
export const FILES = [".claude/settings.json", ".claude/settings.local.json", ".cursor/hooks.json", ".github/CODEOWNERS"];

const CONFIG = ".lessons-register.json";
const DEFAULT_LESSONS = "lessons/team-lessons.md";
const RANK = { allow: 0, ask: 1, deny: 2 };
const SELF = fileURLToPath(import.meta.url);

const ask = (reason) => ({ decision: "ask", reason });
const badInput = (detail) =>
  ask(`The guard could not read this tool call (${detail}), so it cannot tell which file changes. Check the file before you allow the edit.`);
const gitFile = (shown) =>
  ask(
    `${shown} is one of git's own files: it can change which branch git reports, and so whether the lessons register may be edited, or run code on a later git command. Allow it only if you asked for this change; otherwise the agent should use git commands or propose the change in its report.`,
  );

// On Windows, Claude Code's file tools read /c/Users/... as C:\Users\....
const fromMsys = (p, platform) => (platform === "win32" ? p.replace(/^\/([a-z])(?=\/|$)/i, (_, drive) => `${drive.toUpperCase()}:`) : p);
// Node reads \\?\UNC\server\share as a share named UNC, so the CLI's folder walks would climb past the real share.
const fromUncDevice = (p) => (process.platform === "win32" ? p.replace(/^[\\/]{2}[?.][\\/]UNC[\\/]/i, "\\\\") : p);

// Absolute, with . and .. resolved. On Windows, also what Windows drops when it opens
// a file, in its order: a \\?\ or \\.\ prefix; then . and .. (so .:x\.. cancels out);
// then in each part a stream or type after a colon (::$DATA, ::$INDEX_ALLOCATION,
// :notes), so the part is judged as the file or folder it names, and trailing dots
// and spaces.
function normalize(file, ctx) {
  let p = String(file);
  if (ctx.platform === "win32") {
    p = fromMsys(p, ctx.platform)
      .replaceAll("/", "\\").replace(/^\\\\[?.]\\(UNC\\)?/i, (_, unc) => (unc ? "\\\\" : ""));
    return path.win32
      .resolve(ctx.cwd ?? "", p)
      .split("\\")
      .map((part, i) => {
        const drive = i === 0 && /^[a-z]:/i.test(part) ? part.slice(0, 2) : "";
        const name = part.slice(drive.length).replace(/:.*$/, "");
        return drive + (/^\.+$/.test(name) ? name : name.replace(/[. ]+$/, ""));
      })
      .join("\\");
  }
  return path.posix.resolve(ctx.cwd ?? "", p);
}

// Windows and macOS disks ignore case by default; macOS also ignores Unicode form.
function fold(p, platform) {
  if (platform === "win32") return p.toUpperCase().toLowerCase();
  if (platform === "darwin") return p.normalize("NFC").toUpperCase().toLowerCase();
  return p;
}

function isInstructionFile(parts, f) {
  const n = parts.length;
  if (NAMES.some((name) => f(name) === parts[n - 1])) return true;
  const at = (rel, i) => rel.split("/").every((part, j) => f(part) === parts[i + j]);
  for (let i = 0; i < n; i++) {
    if (FOLDERS.some((rel) => i + rel.split("/").length < n && at(rel, i))) return true;
    if (FILES.some((rel) => i + rel.split("/").length === n && at(rel, i))) return true;
  }
  return false;
}

export function decide(ctx) {
  if (!EDIT_TOOLS.includes(ctx.toolName)) return { decision: "allow" };
  if (typeof ctx.filePath !== "string" || ctx.filePath === "") return badInput("no file path");
  const P = ctx.platform === "win32" ? path.win32 : path.posix;
  const f = (s) => fold(s, ctx.platform);
  const key = (p) => f(normalize(p, ctx));
  const file = key(ctx.filePath);
  const git = ctx.git ?? { isRepo: false };
  const config = ctx.config ?? {};
  const base = git.isRepo && git.root ? git.root : ctx.cwd;
  const at = (rel) => key(P.resolve(base, rel));
  // A path under a protected file would turn that file into a folder.
  const isOrUnder = (rel) => at(rel) === file || file.startsWith(at(rel) + P.sep);
  const shown = ctx.filePath;
  const onLessonBranch = git.isRepo && typeof git.branch === "string" && git.branch.startsWith("lesson/");
  const offBranch = git.error
    ? ` git could not read this repository (${git.error}), so the branch is unknown.`
    : ` This branch is ${git.branch ? `"${git.branch}"` : "not a branch (detached HEAD)"}.`;

  if ([config.lessonsPath ?? DEFAULT_LESSONS, ...(config.copies ?? [])].some(isOrUnder)) {
    if (!git.isRepo) {
      return ask(
        `${shown} is a lessons register in a folder without git, so no pull request can review this edit. Allow it only if you asked for this lesson; otherwise the agent should propose it in its report.`,
      );
    }
    if (onLessonBranch) return { decision: "allow" };
    return {
      decision: "deny",
      reason: `${shown} is the team lessons register or a copy of it. It changes only on a lesson/* branch, through a pull request a person approves.${offBranch} Do not edit it here: propose the lesson with the propose-lesson skill, or list it under "Proposed lessons" in your report.`,
    };
  }

  if (isOrUnder(CONFIG)) {
    const what = `${shown} sets which files the guard and the lesson check protect, and the verify command.`;
    if (git.isRepo && !onLessonBranch) {
      return {
        decision: "deny",
        reason: `${what} It changes only on a lesson/* branch, through a pull request a person approves.${offBranch} Do not edit it here: describe the change in your report.`,
      };
    }
    return ask(`${what} Allow it only if you asked for this change; otherwise the agent should describe it in its report.`);
  }

  const parts = file.split(P.sep);
  if (parts.includes(f(".git"))) return gitFile(shown);
  if (isInstructionFile(parts, f) || (config.guardPath && at(config.guardPath) === file)) {
    return ask(
      `${shown} is a file coding agents load as instructions or settings, or the guard itself, so this edit changes how later sessions behave. Allow it only if you asked for this change; otherwise the agent should propose it in its report.`,
    );
  }
  return { decision: "allow" };
}

// The CLI.

const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_(DIR|WORK_TREE|CEILING_DIRECTORIES)$/i.test(key)));
const runGit = (args, cwd, gitDir) =>
  spawnSync("git", args, { cwd, encoding: "utf8", env: gitDir ? { ...gitEnv, GIT_DIR: gitDir } : gitEnv, windowsHide: true });
const gitProblem = (r) => r.error?.message ?? (r.stderr.trim().split(/\r?\n/)[0] || `exit ${r.status}`);

const isFile = (p) => statSync(p, { throwIfNoEntry: false })?.isFile() === true;
const isDir = (p) => statSync(p, { throwIfNoEntry: false })?.isDirectory() === true;

function nearestFolder(file) {
  for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
    if (isDir(dir)) return dir;
    if (path.dirname(dir) === dir) return null;
  }
}

const samePath = (a, b) => fold(path.resolve(a), process.platform) === fold(path.resolve(b), process.platform);

function branchState(root, cwd, gitDir) {
  const branch = runGit(["branch", "--show-current"], cwd, gitDir);
  if (branch.status === 0) return { isRepo: true, root, branch: branch.stdout.trim() || null };
  return { isRepo: true, root, branch: null, error: gitProblem(branch) };
}

// Every repo the file may be in. An edit to git's own files (core.worktree, a .git file
// in a subfolder, a broken HEAD) can make git answer for another folder, so each folder
// above the file that holds a .git is a root, and git reads that .git and no other to
// find its branch. The top folder git reports counts too, unless it is one of those.
// The caller keeps the strictest answer. A git failure is never read as "not a repo":
// the repo exists and its branch is unknown.
function gitStates(folder) {
  const states = [];
  for (let dir = folder; ; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, ".git"))) states.push(branchState(dir, dir, path.join(dir, ".git")));
    if (path.dirname(dir) === dir) break;
  }
  const top = runGit(["rev-parse", "--show-toplevel"], folder);
  if (top.status === 0 && !states.some((s) => samePath(s.root, top.stdout.trim()))) states.push(branchState(top.stdout.trim(), folder));
  return states.length > 0 ? states : [{ isRepo: false }];
}

const configError = (file, message) => Object.assign(new Error(message), { configFile: file });

function readConfig(base) {
  const file = path.join(base, CONFIG);
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw configError(file, `cannot read ${CONFIG}: ${error.code ?? error.message}`);
  }
  let raw;
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw configError(file, `cannot parse ${CONFIG}: ${error.message}`);
  }
  const isPath = (v) => typeof v === "string" && v !== "";
  if (
    raw === null ||
    typeof raw !== "object" ||
    Array.isArray(raw) ||
    ("lessonsPath" in raw && !isPath(raw.lessonsPath)) ||
    ("guardPath" in raw && !isPath(raw.guardPath)) ||
    ("copies" in raw && !(Array.isArray(raw.copies) && raw.copies.every(isPath)))
  ) {
    throw configError(file, `${CONFIG} must be an object where lessonsPath and guardPath are paths and copies is a list of paths`);
  }
  return raw;
}

// The file's real path: links and 8.3 names resolved, for the part that exists.
function realPath(file) {
  const rest = [];
  for (let p = file; ; p = path.dirname(p)) {
    try {
      return path.join(realpathSync.native(p), ...rest);
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
    if (path.dirname(p) === p) return file;
    rest.unshift(path.basename(p));
  }
}

function decideAt(filePath, input) {
  const folder = nearestFolder(filePath) ?? input.cwd;
  const results = gitStates(folder).flatMap((git) => {
    const ctx = { toolName: input.tool_name, filePath, toolInput: input.tool_input, cwd: input.cwd, platform: process.platform, home: homedir(), git };
    let config;
    try {
      config = readConfig(git.isRepo ? git.root : input.cwd);
    } catch (error) {
      if (!error.configFile) throw error;
      // While the config cannot be read, the register at its default path stays protected.
      const fallback = decide({ ...ctx, config: { guardPath: SELF } });
      if (fallback.decision === "deny") return [fallback];
      return [ask(`The guard could not decide (${error.message}). Check the file being edited before you allow it, and fix ${error.configFile} so the guard can decide again.`)];
    }
    // The running guard stays protected when the config names another guardPath.
    return [decide({ ...ctx, config: { guardPath: SELF, ...config } }), decide({ ...ctx, config: { ...config, guardPath: SELF } })];
  });
  if (inGitDir(folder)) results.push(gitFile(filePath));
  return results;
}

// A gitdir need not be named .git (a bare repo, --separate-git-dir, a worktree's gitdir).
// It is spotted by its own files, not by asking git, which the user's git config can stop.
function inGitDir(folder) {
  for (let dir = folder; ; dir = path.dirname(dir)) {
    const has = (name) => path.join(dir, name);
    if (isFile(has("HEAD")) && ((isDir(has("objects")) && isDir(has("refs"))) || isFile(has("commondir")))) return true;
    if (path.dirname(dir) === dir) return false;
  }
}

function hookDecision(stdin) {
  let input;
  try {
    input = JSON.parse(stdin);
  } catch {
    return badInput("the input is not JSON");
  }
  if (input === null || typeof input !== "object" || Array.isArray(input)) return badInput("the input is not a JSON object");
  if (typeof input.tool_name !== "string") return badInput("no tool_name");
  if (!EDIT_TOOLS.includes(input.tool_name)) return { decision: "allow" };
  const toolInput = input.tool_input ?? {};
  const given = ["file_path", "notebook_path"].filter((key) => toolInput[key] !== undefined).map((key) => toolInput[key]);
  if (given.length === 0 || given.some((p) => typeof p !== "string" || p === "")) return badInput("no file path");
  if (typeof input.cwd !== "string" || !path.isAbsolute(input.cwd)) return badInput("no absolute cwd");
  try {
    const files = given.map((p) => path.resolve(input.cwd, fromUncDevice(fromMsys(p, process.platform))));
    const results = [...new Set(files.flatMap((file) => [file, realPath(file)]))].flatMap((p) => decideAt(p, input));
    return results.reduce((a, b) => (RANK[b.decision] > RANK[a.decision] ? b : a));
  } catch (error) {
    return ask(`The guard could not decide (${error.message}). Check the file being edited before you allow it.`);
  }
}

function main() {
  // Windows would otherwise run a git.exe found in the folder git is started in.
  process.env.NoDefaultCurrentDirectoryInExePath = "1";
  let stdin = "";
  try {
    stdin = readFileSync(0, "utf8");
  } catch {
    // No stdin: handled as input that is not JSON.
  }
  const result = hookDecision(stdin);
  if (result.decision === "allow") return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: result.decision, permissionDecisionReason: result.reason },
    }),
  );
}

if (import.meta.main ?? (process.argv[1] && realpathSync(process.argv[1]) === SELF)) main();
