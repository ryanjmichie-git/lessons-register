#!/usr/bin/env node
// Writes the lessons register into each configured copy, and into the team-lessons
// block of the root AGENTS.md, which Cursor and Codex read. The lesson check fails
// until they match the register.
//
// Usage: node sync-lessons.mjs [root]   (keep it in the folder that holds check-lessons.mjs)
// Exit 0 when every file matches, 1 when sync cannot make them match; then it writes nothing.

import { existsSync, lstatSync, mkdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { loadConfig, misspelled, syncPlan } from "./check-lessons.mjs";

// Nothing sync writes may lead outside the repository: a file that exists must be a
// plain file there (a link to one is fine), and a new file's folder must be there.
function checkTarget(realRoot, root, file) {
  const within = (target) => {
    const rel = relative(realRoot, realpathSync.native(target));
    return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
  };
  const target = join(root, file);
  if (lstatSync(target, { throwIfNoEntry: false })) {
    const kind = statSync(target, { throwIfNoEntry: false });
    if (!kind?.isFile() || kind.nlink > 1 || !within(target)) throw new Error(`sync-lessons: ${file} is not a plain file inside the repository. Nothing was written.`);
    return;
  }
  let folder = dirname(target);
  while (!lstatSync(folder, { throwIfNoEntry: false })) folder = dirname(folder);
  if (!within(folder)) throw new Error(`sync-lessons: ${file} leads outside the repository. Nothing was written.`);
}

function main(root) {
  const config = loadConfig(root);
  const spelling = misspelled(root, config);
  if (spelling.length > 0) throw new Error([...spelling, "sync-lessons: nothing was written."].join("\n"));
  if (!existsSync(join(root, config.lessonsPath))) {
    throw new Error(`sync-lessons: ${config.lessonsPath} not found in ${root}. Run it at the repository's top folder.`);
  }
  const plan = syncPlan(root, config);
  const stuck = plan.filter((entry) => entry.text === undefined);
  if (stuck.length > 0) throw new Error(stuck.map((entry) => entry.problem).join("\n"));
  const realRoot = realpathSync.native(root);
  for (const { file } of plan) checkTarget(realRoot, root, file);
  for (const { file, text } of plan) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text, "latin1");
    console.log(`sync-lessons: wrote ${file}`);
  }
  if (plan.length === 0) console.log(`sync-lessons: nothing to change; every copy matches ${config.lessonsPath}.`);
  if (!config.copies.includes("AGENTS.md") && !["AGENTS.md", "AGENTS.override.md"].some((name) => existsSync(join(root, name)))) {
    console.log(`sync-lessons: no AGENTS.md at the top folder, so Cursor and Codex do not see ${config.lessonsPath}. Create one there, then run this again to add the lessons block.`);
  }
}

try {
  main(resolve(process.argv[2] ?? "."));
} catch (error) {
  console.log(error.message);
  process.exitCode = 1;
}
