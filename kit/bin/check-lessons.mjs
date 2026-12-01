#!/usr/bin/env node
// Lesson check. Fails when the lessons register, one of its copies or the config
// changes off a lesson/* branch (committed or not), when a lesson has no source a
// teammate can open, or when the register holds more than 40 lessons.
//
// Usage: node check-lessons.mjs [root]
// Exit 0 when clean, 1 on any problem, one problem per line.
// Optional config at <root>/.lessons-register.json: lessonsPath, copies, baseBranch.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, normalize, relative, resolve } from "node:path";

const CONFIG = ".lessons-register.json";
const CAP = 40;
const LESSON = /^\s*[-*] /;
const SOURCE = "Source:";
const SOURCE_FORMS = [/https?:\/\/\w/i, /\b[0-9a-f]{7,40}\b/i, /[\w./\\-]*[./\\][\w./\\-]*:\d+/];
const RULE = "This file changes only on a lesson/* branch: propose lessons through the propose-lesson skill, and a person approves the pull request.";

function read(root, file, encoding = "utf8") {
  const path = join(root, file);
  if (!existsSync(path)) return null;
  try {
    return readFileSync(path, encoding);
  } catch (error) {
    throw new Error(`${file}: cannot read it (${error.code ?? error.message}).`);
  }
}

function loadConfig(root) {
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
  return { ...config, ...raw };
}

// Where the disk ignores case, git does not: a configured name must be the file's own.
function checkSpelling(root, files) {
  return files
    .filter((file) => existsSync(join(root, file)))
    .flatMap((file) => {
      const actual = relative(realpathSync.native(root), realpathSync.native(join(root, file)));
      const expected = normalize(file);
      if (actual === expected || actual.toLowerCase() !== expected.toLowerCase()) return [];
      return [`${file}: the file on disk is named ${actual.replaceAll("\\", "/")}. Use that exact name in ${CONFIG}, or rename the file: git compares names case by case.`];
    });
}

function checkRegister(text, path) {
  const problems = [];
  let count = 0;
  text.split(/\r?\n/).forEach((line, index) => {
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

// Replace refs could swap the contents git reports, so they are switched off.
function git(root, args, encoding = "utf8") {
  const r = spawnSync("git", ["--no-replace-objects", ...args], { cwd: root, encoding });
  if (r.error?.code === "ENOENT") throw new Error("check-lessons: git was not found. Install git, or add it to PATH.");
  return { status: r.status, out: r.stdout ?? "" };
}

function blob(root, rev, file) {
  const r = git(root, ["cat-file", "blob", `${rev}:./${normalize(file).replaceAll("\\", "/")}`], "latin1");
  return r.status === 0 ? r.out : null;
}

// Compare contents, not git's diff: ignore rules, index flags and diff drivers
// are local state that could hide an edit. Line endings do not count.
function changed(root, mergeBase, file) {
  const text = (version) => (version === null ? null : version.replaceAll("\r\n", "\n"));
  const base = text(blob(root, mergeBase, file));
  const versions = [blob(root, "HEAD", file), blob(root, "", file), read(root, file, "latin1")];
  return versions.some((version) => text(version) !== base);
}

function checkBranch(root, config, env) {
  const branch = env.GITHUB_HEAD_REF || git(root, ["branch", "--show-current"]).out.trim();
  if (branch.startsWith("lesson/")) return [];
  const files = [CONFIG, config.lessonsPath, ...config.copies];
  if (git(root, ["rev-parse", "--verify", "-q", "HEAD"]).status !== 0) {
    if (!files.some((file) => existsSync(join(root, file)))) return [];
    return [`${config.lessonsPath}: cannot check the branch rule: found no commit in ${root}. Run the check inside a git repository that has at least one commit.`];
  }
  const bases = [
    ...(env.GITHUB_BASE_REF ? [`remotes/origin/${env.GITHUB_BASE_REF}`] : []),
    `heads/${config.baseBranch}`,
    `remotes/origin/${config.baseBranch}`,
  ];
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
  return files.filter((file) => changed(root, mergeBase, file)).map((file) => `${file}: changed on ${where}. ${RULE}`);
}

function run(root, env) {
  try {
    const config = loadConfig(root);
    const spelling = checkSpelling(root, [CONFIG, config.lessonsPath, ...config.copies]);
    if (spelling.length > 0) return { problems: spelling };
    const text = read(root, config.lessonsPath);
    const { problems, count } = text === null ? { problems: [], count: 0 } : checkRegister(text, config.lessonsPath);
    problems.push(...checkBranch(root, config, env));
    return { problems, config, count };
  } catch (error) {
    return { problems: [error.message] };
  }
}

const { problems, config, count } = run(resolve(process.argv[2] ?? "."), process.env);
for (const problem of problems) console.log(problem);
if (problems.length === 0) console.log(`check-lessons: ok (${config.lessonsPath}, ${count} lessons)`);
process.exitCode = problems.length === 0 ? 0 : 1;
