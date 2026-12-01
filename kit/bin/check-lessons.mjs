#!/usr/bin/env node
// Lesson check. Fails when a lesson has no source a teammate can open, or when
// the register holds more than 40 lessons.
//
// Usage: node check-lessons.mjs [root]
// Exit 0 when clean, 1 on any problem, one problem per line.
// Optional config at <root>/.lessons-register.json: lessonsPath, copies, baseBranch.

import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const CONFIG = ".lessons-register.json";
const CAP = 40;
const LESSON = /^\s*[-*] /;
const SOURCE = "Source:";
const SOURCE_FORMS = [/https?:\/\/\w/i, /\b[0-9a-f]{7,40}\b/i, /[\w./\\-]*[./\\][\w./\\-]*:\d+/];

function loadConfig(root) {
  const config = { lessonsPath: "lessons/team-lessons.md", copies: [], baseBranch: "main" };
  const file = join(root, CONFIG);
  if (!existsSync(file)) return config;
  let raw;
  try {
    raw = JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, ""));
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

function run(root) {
  let config;
  try {
    config = loadConfig(root);
  } catch (error) {
    return { problems: [error.message] };
  }
  const register = join(root, config.lessonsPath);
  if (!existsSync(register)) return { problems: [], config, count: 0 };
  return { ...checkRegister(readFileSync(register, "utf8"), config.lessonsPath), config };
}

const { problems, config, count } = run(resolve(process.argv[2] ?? "."));
for (const problem of problems) console.log(problem);
if (problems.length === 0) console.log(`check-lessons: ok (${config.lessonsPath}, ${count} lessons)`);
process.exitCode = problems.length === 0 ? 0 : 1;
