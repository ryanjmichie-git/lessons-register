#!/usr/bin/env node
// Instruction-file check. Fails when a file the guard protects (instruction files,
// settings, skills, hooks, the lessons register, its copies and the config) holds a
// character a person cannot see but an agent reads: any code point Unicode marks
// Default_Ignorable (bidirectional controls, zero-width characters, tags, variation
// selectors and more), the "rules file backdoor", or a control character other than
// tab, line feed and carriage return (an escape code can hide text in a terminal).
// Whole emoji sequences are allowed, and so is a byte order mark as a file's first
// character. A protected file must be UTF-8 text.
//
// Usage: node check-instructions.mjs [folder]
// Checks every file git lists in the folder's repository, tracked or untracked and
// not ignored. Exit 0 when clean, 1 on any problem, one problem per line.

import { isUtf8 } from "node:buffer";
import { spawnSync } from "node:child_process";
import { lstatSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./check-lessons.mjs";
import { decide } from "./guard-instructions.mjs";

const SELF = fileURLToPath(import.meta.url);
const IGNORABLE = /\p{Default_Ignorable_Code_Point}/u;
// A family emoji joins its parts with U+200D, a flag spells its region in tags.
const EMOJI = /\p{RGI_Emoji}/gv;
// Names for the common ones, as code points, so this file holds none of them. From the
// Unicode Character Database (UnicodeData.txt, Unicode 18.0.0).
const NAMES = new Map([
  [0x061c, "ARABIC LETTER MARK"],
  [0x200b, "ZERO WIDTH SPACE"],
  [0x200c, "ZERO WIDTH NON-JOINER"],
  [0x200d, "ZERO WIDTH JOINER"],
  [0x200e, "LEFT-TO-RIGHT MARK"],
  [0x200f, "RIGHT-TO-LEFT MARK"],
  [0x202a, "LEFT-TO-RIGHT EMBEDDING"],
  [0x202b, "RIGHT-TO-LEFT EMBEDDING"],
  [0x202c, "POP DIRECTIONAL FORMATTING"],
  [0x202d, "LEFT-TO-RIGHT OVERRIDE"],
  [0x202e, "RIGHT-TO-LEFT OVERRIDE"],
  [0x2060, "WORD JOINER"],
  [0x2066, "LEFT-TO-RIGHT ISOLATE"],
  [0x2067, "RIGHT-TO-LEFT ISOLATE"],
  [0x2068, "FIRST STRONG ISOLATE"],
  [0x2069, "POP DIRECTIONAL ISOLATE"],
  [0xfeff, "ZERO WIDTH NO-BREAK SPACE"],
]);
const nameOf = (cp) => NAMES.get(cp) ?? (cp >= 0xe0000 && cp <= 0xe007f ? "TAG CHARACTER" : "");
// C0 and C1 controls (category Cc) but tab; lines are already split at LF and CR.
const isControl = (cp) => (cp < 0x20 && cp !== 0x09) || (cp >= 0x7f && cp <= 0x9f);

// git finds the repository from the folder: GIT_DIR or GIT_WORK_TREE could point it elsewhere.
const GIT_ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !["GIT_DIR", "GIT_WORK_TREE"].includes(key.toUpperCase())));
const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: Infinity, env: GIT_ENV });

function hidden(text, file) {
  const found = [];
  text.split(/\r\n|\r|\n/).forEach((line, i) => {
    let col = 0;
    // Each emoji becomes as many x as it has code points, so columns stay right.
    for (const c of line.replace(EMOJI, (emoji) => "x".repeat([...emoji].length))) {
      col += 1;
      const cp = c.codePointAt(0);
      if (!(IGNORABLE.test(c) || isControl(cp)) || (cp === 0xfeff && i === 0 && col === 1)) continue;
      const code = `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
      const name = nameOf(cp);
      found.push(`${file}:${i + 1}:${col}: ${code}${name ? ` ${name}` : ""} is invisible and can hide or reorder the text an agent reads. Delete it.`);
    }
  });
  return found;
}

// Any other encoding (UTF-16, Latin-1, one a .gitattributes working-tree-encoding gives
// on checkout) would hide the characters from this check but maybe not from an agent.
// UTF-16 or UTF-32 without a BOM can be valid UTF-8 byte by byte, but holds NUL bytes.
function read(path, file) {
  const bytes = readFileSync(path);
  if (!isUtf8(bytes) || bytes.includes(0)) {
    return [`${file}: not UTF-8 text, so this check cannot read it as an agent might. Save it as UTF-8, or keep binary files out of the folders agents load.`];
  }
  return hidden(bytes.toString("utf8"), file);
}

// With a working-tree-encoding attribute, git may check out other bytes than it stores,
// so what CI reads is not what was committed; some encodings of it are also valid UTF-8
// with no NUL. Each file is asked about at its own path and, through a symlinked folder,
// at its real path in the repository, where git applies the attribute on checkout.
// A problem per path that has one, or a string when git fails.
function workingTreeEncodings(root, files) {
  const top = realpathSync(root);
  const asked = files.flatMap((file) => {
    const real = relative(top, realpathSync(join(root, file))).replaceAll("\\", "/");
    const inside = real !== ".." && !real.startsWith("../") && !isAbsolute(real);
    return inside && real !== file ? [[file, file], [file, real]] : [[file, file]];
  });
  if (asked.length === 0) return [];
  const r = spawnSync("git", ["check-attr", "--stdin", "-z", "working-tree-encoding"], {
    cwd: root,
    input: asked.map(([, path]) => `${path}\0`).join(""),
    encoding: "utf8",
    maxBuffer: Infinity,
    env: GIT_ENV,
  });
  if (r.status !== 0) return `check-instructions: git could not read the files' attributes: ${(r.stderr ?? "").trim()}`;
  // git answers path, attribute, value for each path, in the order asked.
  const fields = r.stdout.split("\0");
  return asked.flatMap(([file, path], k) => {
    const value = fields[k * 3 + 2];
    if (value === "unspecified" || value === "unset") return [];
    const what = path === file ? "it" : path;
    return [`${file}: .gitattributes gives ${what} working-tree-encoding=${value}, so git may check out other bytes than it stores, and this check cannot judge the text. Remove that attribute.`];
  });
}

function run(folder) {
  if (!statSync(folder, { throwIfNoEntry: false })?.isDirectory()) return { problems: [`check-instructions: ${folder} does not exist or is not a folder.`] };
  const top = git(folder, ["rev-parse", "--show-toplevel"]);
  if (top.error?.code === "ENOENT") return { problems: ["check-instructions: git was not found. Install git, or add it to PATH."] };
  if (top.status !== 0) return { problems: [`check-instructions: ${folder} is not a git repository, or a folder in one. Run it in the repository to check.`] };
  const root = top.stdout.trim();
  let config;
  try {
    config = loadConfig(root);
  } catch (error) {
    return { problems: [`check-instructions: ${error.message}`] };
  }
  const listed = git(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]);
  if (listed.status !== 0) return { problems: [`check-instructions: git could not list the files: ${listed.stderr.trim()}`] };
  // A file is checked when the guard would not let an agent write it on a branch other than lesson/*.
  const protectedFile = (file) =>
    decide({ toolName: "Write", filePath: join(root, file), cwd: root, platform: process.platform, git: { isRepo: true, root, branch: "main" }, config }).decision !== "allow";
  // git lists a link to a folder as one entry; each file under it is judged at its path
  // through the link, where agents load it.
  const throughLinks = (file) => {
    const full = join(root, file);
    if (!lstatSync(full, { throwIfNoEntry: false })?.isSymbolicLink() || !statSync(full, { throwIfNoEntry: false })?.isDirectory()) return [file];
    return readdirSync(full, { recursive: true }).map((sub) => `${file}/${sub.replaceAll("\\", "/")}`);
  };
  const files = [...new Set(listed.stdout.split("\0").filter(Boolean))]
    .flatMap(throughLinks)
    .filter((file) => protectedFile(file) && statSync(join(root, file), { throwIfNoEntry: false })?.isFile());
  const encodings = workingTreeEncodings(root, files);
  if (typeof encodings === "string") return { problems: [encodings] };
  return { files, problems: [...encodings, ...files.flatMap((file) => read(join(root, file), file))] };
}

function main() {
  const { files, problems } = run(resolve(process.argv[2] ?? "."));
  for (const problem of problems) console.log(problem);
  if (problems.length === 0) console.log(`check-instructions: ok (${files.length} instruction files)`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

if (import.meta.main ?? (process.argv[1] && realpathSync(process.argv[1]) === SELF)) main();
