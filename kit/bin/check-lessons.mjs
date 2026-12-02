#!/usr/bin/env node
// Lesson check. Fails when the lessons register, one of its copies or the config
// changes off a lesson/* branch (committed or not), when a lesson has no source a
// teammate can open, when the register holds more than 40 lessons, or when a copy, or
// the team-lessons block in the root AGENTS.md, does not match the register.
//
// Usage: node check-lessons.mjs [root]
// Exit 0 when clean, 1 on any problem, one problem per line.
// Optional config at <root>/.lessons-register.json: lessonsPath, copies, baseBranch.

import { isUtf8 } from "node:buffer";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
const CONFIG = ".lessons-register.json";
// Each file at the top folder that a tool reads as AGENTS.md carries the lessons block:
// Codex reads AGENTS.override.md in place of AGENTS.md in the same folder.
const AGENTS = { "AGENTS.md": "Cursor and Codex, which read it", "AGENTS.override.md": "Codex, which reads it in place of AGENTS.md" };
const BLOCK_START = "<!-- team-lessons:start";
const BLOCK_END = "<!-- team-lessons:end -->";
const CAP = 40;
const LESSON = /^\s*[-*] /;
const SOURCE = "Source:";
const SOURCE_FORMS = [/https?:\/\/\w/i, /\b[0-9a-f]{7,40}\b/i, /[\w./\\-]*[./\\][\w./\\-]*:\d+/];
const RULE = "This file changes only on a lesson/* branch: propose lessons through the propose-lesson skill, and a person approves the pull request.";

const gitPath = (file) => posix.normalize(file.replaceAll("\\", "/"));

function read(root, file, encoding = "utf8") {
  const path = join(root, file);
  if (!existsSync(path)) return null;
  try {
    return readFileSync(path, encoding);
  } catch (error) {
    throw new Error(`${file}: cannot read it (${error.code ?? error.message}).`);
  }
}

export function loadConfig(root) {
  const config = { lessonsPath: "lessons/team-lessons.md", copies: [], baseBranch: "main" };
  const json = read(root, CONFIG);
  if (json === null) return config;
  let raw;
  try {
    raw = JSON.parse(json.replace(/^﻿/, ""));
  } catch (error) {
    throw new Error(`${CONFIG}: cannot parse it as JSON: ${error.message}`);
  }
  const text = (v) => typeof v === "string" && v !== "";
  if (
    raw === null ||
    typeof raw !== "object" ||
    Array.isArray(raw) ||
    ("lessonsPath" in raw && !text(raw.lessonsPath)) ||
    ("baseBranch" in raw && !text(raw.baseBranch)) ||
    ("copies" in raw && !(Array.isArray(raw.copies) && raw.copies.every(text)))
  ) {
    throw new Error(`${CONFIG}: expected an object where lessonsPath and baseBranch are non-empty strings and copies is a list of paths.`);
  }
  const merged = { ...config, ...raw };
  const outside = [merged.lessonsPath, ...merged.copies].find((file) => /^(\/|\.\.?(\/|$))|\/$|:/.test(gitPath(file)));
  if (outside !== undefined) {
    throw new Error(`${CONFIG}: "${outside}" must name a file inside the repository, relative to its top folder, such as lessons/team-lessons.md.`);
  }
  return { ...merged, lessonsPath: gitPath(merged.lessonsPath), copies: merged.copies.map(gitPath) };
}

// Where the disk ignores case or knows a file by a short 8.3 name, git does not: a
// configured name must be the file's own. Each part is looked up in its folder's listing.
// Sync runs this first too, so it never writes one file under two names.
export function misspelled(root, config) {
  return [CONFIG, config.lessonsPath, ...config.copies]
    .filter((file) => existsSync(join(root, file)))
    .flatMap((file) => {
      const parts = file.split("/");
      if (parts.every((part, i) => readdirSync(join(root, ...parts.slice(0, i))).includes(part))) return [];
      const actual = relative(realpathSync.native(root), realpathSync.native(join(root, file)));
      return [`${file}: the file on disk is named ${actual.replaceAll("\\", "/")}. Use that exact name in ${CONFIG}, or rename the file: git compares names exactly.`];
    });
}

function checkRegister(bytes, path) {
  if (!isUtf8(bytes) || bytes.includes(0)) return { problems: [`${path}: not UTF-8 text. Save it as UTF-8.`], count: 0 };
  const text = bytes.toString("utf8");
  const problems = [];
  let count = 0;
  text.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (!LESSON.test(line)) return;
    count += 1;
    const at = line.indexOf(SOURCE);
    const source = at === -1 ? "" : line.slice(at + SOURCE.length);
    if (!SOURCE_FORMS.some((form) => form.test(source))) {
      problems.push(
        `${path}:${index + 1}: this lesson has no source a teammate can open. After "${SOURCE}", give an http(s) URL, a commit hash (7-40 hex characters) or a path:line reference such as src/app.js:12.`,
      );
    }
  });
  if (count > CAP) {
    problems.push(`${path}: ${count} lessons; the cap is ${CAP}. Merge lessons, or turn ones that recur into checks.`);
  }
  return { problems, count };
}

// Cursor and Codex read AGENTS.md and cannot include another file, so the root
// AGENTS.md carries the register's text in a marked block. Files are compared as
// bytes (latin1 strings); line endings do not count.
const lf = (text) => text.replaceAll("\r\n", "\n");

export function lessonsBlock(lessonsPath, register) {
  const start = Buffer.from(`${BLOCK_START} (generated from ${lessonsPath} by sync-lessons.mjs; edit that file) -->`).toString("latin1");
  const body = register === "" || register.endsWith("\n") ? register : `${register}\n`;
  return `${start}\n${body}${BLOCK_END}`;
}

// Where the block sits in text: null when there is none, "broken" when its markers are.
function findBlock(text) {
  const count = (marker) => text.split(marker).length - 1;
  const from = text.indexOf(BLOCK_START);
  const end = text.indexOf(BLOCK_END);
  if (from === -1 && end === -1) return null;
  if (count(BLOCK_START) !== 1 || count(BLOCK_END) !== 1 || end < from) return "broken";
  return { from, to: end + BLOCK_END.length };
}

function syncCommand(root) {
  const sync = join(dirname(SELF), "sync-lessons.mjs");
  const rel = relative(root, sync);
  const shown = rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel) ? sync : rel.replaceAll("\\", "/");
  return `From the repository's top folder, run: node ${/\s/.test(shown) ? `"${shown}"` : shown}`;
}

// The entry for one AGENTS file, or null when its block matches.
function blockEntry(name, agents, block, lessonsPath, run) {
  const at = findBlock(agents);
  if (at === "broken") {
    const problem = `${name}: the team-lessons block markers are broken. Keep one "${BLOCK_START} ... -->" line and one "${BLOCK_END}" line after it, or delete both and the text between them. ${run}`;
    return { file: name, problem };
  }
  if (at === null) {
    const gap = agents === "" ? "" : agents.endsWith("\n") ? "\n" : "\n\n";
    const problem = `${name}: has no team-lessons block, so ${lessonsPath} does not reach ${AGENTS[name]}. ${run}`;
    return { file: name, text: `${agents}${gap}${block}\n`, problem };
  }
  if (lf(agents.slice(at.from, at.to)) === lf(block)) return null;
  const problem = `${name}: its team-lessons block differs from ${lessonsPath}. Change lessons in the register, on a lesson/* branch, never in the block. ${run}`;
  return { file: name, text: agents.slice(0, at.from) + block + agents.slice(at.to), problem };
}

// What sync-lessons.mjs would write: each copy and each AGENTS file at the top folder
// that does not match the register, with its new text, or no text when sync cannot fix it.
export function syncPlan(root, config) {
  const register = read(root, config.lessonsPath, "latin1");
  if (register === null) return [];
  const run = syncCommand(root);
  const plan = config.copies
    .filter((file) => {
      const copy = read(root, file, "latin1");
      return copy === null || lf(copy) !== lf(register);
    })
    .map((file) => ({ file, text: register, problem: `${file}: does not match ${config.lessonsPath}, and a copy must. ${run}` }));
  // A configured copy is a whole-file copy, by any spelling the disk may match.
  const targets = Object.keys(AGENTS)
    .filter((name) => !config.copies.some((file) => fold(file) === fold(name)))
    .map((name) => [name, read(root, name, "latin1")])
    .filter(([, agents]) => agents !== null);
  if (targets.length === 0) return plan;
  // A marker inside the register would end the block early, and no sync could fix it.
  const line = register.split(/\r\n|\r|\n/).findIndex((text) => text.includes(BLOCK_START) || text.includes(BLOCK_END));
  if (line !== -1) {
    const problem = `${config.lessonsPath}:${line + 1}: this line holds the text that marks the lessons block in ${targets[0][0]}, so the block cannot be told apart. Reword the line.`;
    return [...plan, { file: config.lessonsPath, problem }];
  }
  const block = lessonsBlock(config.lessonsPath, register);
  return [...plan, ...targets.map(([name, agents]) => blockEntry(name, agents, block, config.lessonsPath, run)).filter(Boolean)];
}

// Replace refs could swap the contents git reports, so they are switched off. git finds
// the repository from the root, as in CI: GIT_DIR or GIT_WORK_TREE in the environment
// could make a subfolder look like the top.
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !["GIT_DIR", "GIT_WORK_TREE"].includes(key.toUpperCase())));

function git(root, args, encoding = "utf8") {
  const r = spawnSync("git", ["--no-replace-objects", ...args], { cwd: root, encoding, maxBuffer: Infinity, env: GIT_ENV });
  if (r.error?.code === "ENOENT") throw new Error("check-lessons: git was not found. Install git, or add it to PATH.");
  return { status: r.status, out: r.stdout ?? "", err: (r.stderr ?? "").trim() };
}

// The text git stores for a file at rev ("" for the index), or null when it has none.
// Any other git failure throws, so a broken repo cannot pass for a deleted file.
function stored(root, rev, file) {
  const where = rev ? `commit ${rev}` : "the index";
  const spec = `:(literal)${file}`;
  const list = rev ? git(root, ["ls-tree", "-z", rev, "--", spec]) : git(root, ["ls-files", "-s", "-z", "--", spec]);
  if (list.status !== 0) throw new Error(`${file}: git could not read ${where}: ${list.err}`);
  const entry = list.out.split("\0")[0];
  if (!entry) return null;
  const blob = git(root, ["cat-file", "blob", entry.split(/\s/)[rev ? 2 : 1]], "latin1");
  if (blob.status !== 0) throw new Error(`${file}: git could not read its copy in ${where}: ${blob.err}`);
  return blob.out;
}

// Compare contents, not git's diff: ignore rules, index flags and diff drivers
// are local state that could hide an edit. Line endings do not count.
function changed(root, mergeBase, file) {
  const text = (version) => (version === null ? null : version.replaceAll("\r\n", "\n"));
  const base = text(stored(root, mergeBase, file));
  const versions = [stored(root, "HEAD", file), stored(root, "", file), read(root, file, "latin1")];
  return versions.some((version) => text(version) !== base);
}

// On a disk that tells case apart, a branch can add Lessons/Team-Lessons.md beside
// the register; a checkout that ignores case then loads one of the two. So every
// name that git holds, committed or staged, and that matches a protected name is
// checked too. Names match by Unicode case and NFC form, as wide as any file system.
const fold = (name) => name.normalize("NFC").toUpperCase().toLowerCase();

function spellings(root, mergeBase, files) {
  const lists = [
    git(root, ["diff-tree", "-r", "--name-only", "-z", mergeBase, "HEAD"]),
    git(root, ["diff-index", "--cached", "-r", "--name-only", "-z", mergeBase]),
  ];
  const failed = lists.find((list) => list.status !== 0);
  if (failed) throw new Error(`${files[1]}: git could not compare with the base: ${failed.err}`);
  const names = new Set(files.map(fold));
  const variants = lists.flatMap((list) => list.out.split("\0")).filter((name) => name && names.has(fold(name)));
  return [...new Set([...files, ...variants])];
}

const hasGitFolder = (dir) => existsSync(join(dir, ".git")) || (dirname(dir) !== dir && hasGitFolder(dirname(dir)));

function checkBranch(root, config, env) {
  const branch = env.GITHUB_HEAD_REF || git(root, ["branch", "--show-current"]).out.trim();
  if (branch.startsWith("lesson/")) return [];
  const files = [CONFIG, config.lessonsPath, ...config.copies];
  const bases = [
    ...(env.GITHUB_BASE_REF ? [`remotes/origin/${env.GITHUB_BASE_REF}`] : []),
    `heads/${config.baseBranch}`,
    `remotes/origin/${config.baseBranch}`,
  ];
  const head = git(root, ["rev-parse", "--verify", "-q", "HEAD"]);
  if (head.status !== 0) {
    if (head.status !== 1 && hasGitFolder(root)) {
      throw new Error(`${config.lessonsPath}: cannot check the branch rule: git could not read this repository: ${head.err}`);
    }
    // Outside git, or before a repo's first commit, there is nothing to compare. A branch
    // with no commit yet, in a repo that has commits, may have deleted the register.
    const commits = head.status === 1 ? git(root, ["rev-list", "-n", "1", "--all"]) : { status: 0, out: "" };
    if (commits.status === 0 && commits.out === "" && !files.some((file) => existsSync(join(root, file)))) return [];
    return [
      `${config.lessonsPath}: cannot check the branch rule: found no commit at HEAD in ${root}. Run the check in a git repository, on a branch that has at least one commit.`,
    ];
  }
  let mergeBase;
  for (const base of bases) {
    const r = git(root, ["merge-base", "HEAD", `refs/${base}`]);
    if (r.status === 0) {
      mergeBase = r.out.trim();
      break;
    }
  }
  if (!mergeBase) {
    const tried = bases.map((base) => base.replace(/^(heads|remotes)\//, "")).join(", ");
    return [
      `${config.lessonsPath}: cannot check the branch rule: no base branch found (tried ${tried}). Fetch the base branch, or set baseBranch in ${CONFIG}; in CI, set fetch-depth: 0 on actions/checkout.`,
    ];
  }
  const where = branch ? `branch "${branch}"` : "a detached HEAD";
  return spellings(root, mergeBase, files)
    .filter((file) => changed(root, mergeBase, file))
    .map((file) => `${file}: changed on ${where}. ${RULE}`);
}

function run(root, env) {
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) return { problems: [`check-lessons: ${root} does not exist or is not a folder.`] };
  try {
    const prefix = git(root, ["rev-parse", "--show-prefix"]);
    if (prefix.status === 0 && prefix.out.trim() !== "") {
      return { problems: [`check-lessons: ${root} is a subfolder of its git repository. Run the check at the repository's top folder.`] };
    }
    const config = loadConfig(root);
    const spelling = misspelled(root, config);
    if (spelling.length > 0) return { problems: spelling };
    const bytes = read(root, config.lessonsPath, null);
    const { problems, count } = bytes === null ? { problems: [], count: 0 } : checkRegister(bytes, config.lessonsPath);
    problems.push(...syncPlan(root, config).map((entry) => entry.problem));
    problems.push(...checkBranch(root, config, env));
    return { problems, config, count };
  } catch (error) {
    return { problems: [error.message] };
  }
}

function main() {
  const { problems, config, count } = run(resolve(process.argv[2] ?? "."), process.env);
  for (const problem of problems) console.log(problem);
  if (problems.length === 0) console.log(`check-lessons: ok (${config.lessonsPath}, ${count} lessons)`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

if (import.meta.main ?? (process.argv[1] && realpathSync(process.argv[1]) === SELF)) main();
