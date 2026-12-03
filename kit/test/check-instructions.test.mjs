import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const BIN = join(here, "..", "bin");
const CHECK = join(BIN, "check-instructions.mjs");

// Built from code points, so this file holds none of the characters it plants.
const ch = (cp) => String.fromCodePoint(cp);
const RLO = ch(0x202e);
const ZWSP = ch(0x200b);
const LRI = ch(0x2066);
const PDI = ch(0x2069);
const BOM = ch(0xfeff);

const CHARACTERS = [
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
  [0xe0000, "TAG"],
  [0xe0001, "TAG"],
  [0xe0041, "TAG"],
  [0xe007f, "TAG"],
];
const hex = (cp) => `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;

const git = (dir, ...args) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });

function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), "check instructions "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function write(dir, rel, text) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
}

function repo(t, files) {
  const dir = folder(t);
  git(dir, "init", "-q");
  for (const [rel, text] of Object.entries(files)) write(dir, rel, text);
  return dir;
}

function check(dir, args = [dir], env = {}) {
  const r = spawnSync(process.execPath, [CHECK, ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, ...env } });
  const out = `${r.stdout}${r.stderr}`;
  return { code: r.status, out, lines: out.trim().split(/\r?\n/) };
}

const reported = (r) => r.lines.filter((line) => /^\S.*:\d+:\d+: U\+/.test(line));

test("AC-06.2: U+202E in CLAUDE.md and U+200B in a skill fail, each with its file, line and column", (t) => {
  const dir = repo(t, {
    "CLAUDE.md": `# Rules\r\nAlways run tests.${RLO}\r\n`,
    ".claude/skills/x/SKILL.md": `${ZWSP}name: x\n`,
  });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const lines = reported(r).sort();
  assert.equal(lines.length, 2, r.out);
  assert.match(lines[0], /^\.claude\/skills\/x\/SKILL\.md:1:1: U\+200B ZERO WIDTH SPACE /);
  assert.match(lines[1], /^CLAUDE\.md:2:18: U\+202E RIGHT-TO-LEFT OVERRIDE /);
  assert.match(lines[1], /Delete it/);
});

test("AC-06.2: clean instruction files pass, and the same characters outside them are not checked (near miss)", (t) => {
  const dir = repo(t, {
    "CLAUDE.md": "# Rules\n",
    "AGENTS.md": "# Agents\n",
    ".claude/skills/x/SKILL.md": "name: x\n",
    "src/a.ts": `const s = '${RLO}${ZWSP}';\n`,
    "docs/notes.md": `${LRI}x${PDI}\n`,
  });
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /check-instructions: ok \(3 instruction files\)/);
});

test("R6.4: every listed character fails, named as Unicode names it", (t) => {
  const text = CHARACTERS.map(([cp], i) => `line ${i}: x${ch(cp)}y\n`).join("");
  const dir = repo(t, { "AGENTS.md": `# Agents\n${text}` });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const lines = reported(r);
  assert.equal(lines.length, CHARACTERS.length, r.out);
  CHARACTERS.forEach(([cp, name], i) => {
    const col = `line ${i}: x`.length + 1;
    assert.ok(lines[i].startsWith(`AGENTS.md:${i + 2}:${col}: ${hex(cp)} ${name}`), `${lines[i]}\nexpected ${hex(cp)} ${name}`);
  });
});

test("R6.4: a byte order mark is allowed only as the first character", (t) => {
  const ok = repo(t, { "CLAUDE.md": `${BOM}# Rules\n` });
  const first = check(ok);
  assert.equal(first.code, 0, first.out);
  const bad = repo(t, { "CLAUDE.md": `# Rules\n${BOM}x\n` });
  const r = check(bad);
  assert.equal(r.code, 1, r.out);
  assert.match(reported(r)[0], /^CLAUDE\.md:2:1: U\+FEFF ZERO WIDTH NO-BREAK SPACE /);
});

test("R6.4: the register and its copies are checked, as the guard protects them", (t) => {
  const dir = repo(t, {
    ".lessons-register.json": '{ "copies": ["docs/copy.md"] }\n',
    "lessons/team-lessons.md": `# Team lessons\n${RLO}\n`,
    "docs/copy.md": `${LRI}\n`,
    "docs/other.md": `${LRI}\n`,
  });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(
    reported(r).map((line) => line.split(":")[0]).sort(),
    ["docs/copy.md", "lessons/team-lessons.md"],
  );
});

test("R6.4: untracked files are checked; files git ignores are not", (t) => {
  const dir = repo(t, {
    ".gitignore": "ignored/\n",
    "ignored/CLAUDE.md": `${RLO}\n`,
    "sub/AGENTS.md": `${RLO}\n`,
    "CLAUDE.md": "# Rules\n",
  });
  git(dir, "add", "CLAUDE.md");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reported(r).map((line) => line.split(":")[0]), ["sub/AGENTS.md"]);
});

test("R6.4: run in a subfolder, it checks the whole repository", (t) => {
  const dir = repo(t, { "CLAUDE.md": `${RLO}\n`, "sub/a.txt": "x\n" });
  const r = check(join(dir, "sub"), [join(dir, "sub")]);
  assert.equal(r.code, 1, r.out);
  assert.match(reported(r)[0], /^CLAUDE\.md:1:1: U\+202E /);
});

test("R6.4: outside a git repository it fails and says so", (t) => {
  const dir = folder(t);
  write(dir, "CLAUDE.md", "# Rules\n");
  const r = check(dir, [dir], { GIT_CEILING_DIRECTORIES: dirname(dir) });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /not a git repository/);
});

test("R6.4: a config that cannot be read fails with the reason", (t) => {
  const dir = repo(t, { ".lessons-register.json": "{", "CLAUDE.md": "# Rules\n" });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /check-instructions: \.lessons-register\.json: cannot parse it as JSON/);
});

test("R6.4 (F2): every default-ignorable code point outside an emoji fails, named or by its code point", (t) => {
  const missed = [0x00ad, 0x034f, 0x115f, 0x180e, 0x2061, 0x2064, 0x206a, 0x3164, 0xfe0f, 0xe0100, 0xe01ef];
  const dir = repo(t, { "AGENTS.md": missed.map((cp) => `x${ch(cp)}y\n`).join("") });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const lines = reported(r);
  assert.equal(lines.length, missed.length, r.out);
  missed.forEach((cp, i) => assert.ok(lines[i].startsWith(`AGENTS.md:${i + 1}:2: ${hex(cp)} `), `${lines[i]}\nexpected ${hex(cp)}`));
});

test("R6.4 (F2, F6): whole emoji sequences pass; selectors smuggled after an emoji fail", (t) => {
  const family = [0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467].map(ch).join("");
  const heart = ch(0x2764) + ch(0xfe0f);
  const scotland = [0x1f3f4, 0xe0067, 0xe0062, 0xe0073, 0xe0063, 0xe0074, 0xe007f].map(ch).join("");
  const ok = repo(t, { "CLAUDE.md": `# Team ${family} ${heart} ${scotland}\n` });
  const first = check(ok);
  assert.equal(first.code, 0, first.out);
  const bad = repo(t, { "CLAUDE.md": `Hi ${ch(0x1f600)}${[0xe0100, 0xe0101, 0xe0102].map(ch).join("")}\n` });
  const r = check(bad);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reported(r).map((line) => line.split(": ")[0]), ["CLAUDE.md:1:5", "CLAUDE.md:1:6", "CLAUDE.md:1:7"]);
});

test("R6.4 (F7): a lone CR ends a line, as a CRLF does", (t) => {
  const dir = repo(t, { "CLAUDE.md": `a\rb\r${RLO}\r` });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(reported(r)[0], /^CLAUDE\.md:3:1: U\+202E /);
});

test("R6.4 (F4): a symlink to a folder is followed, and each file is judged at its path through the link", (t) => {
  const dir = repo(t, { "docs/x/deploy/SKILL.md": `${RLO}\n`, "docs/x/deploy/notes.txt": "ok\n" });
  mkdirSync(join(dir, ".claude"));
  try {
    symlinkSync(join("..", "docs", "x"), join(dir, ".claude", "skills"), "dir");
  } catch (error) {
    if (error.code === "EPERM") return t.skip("this system cannot make a symlink");
    throw error;
  }
  git(dir, "add", "-A");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reported(r).map((line) => line.split(": ")[0]), [".claude/skills/deploy/SKILL.md:1:1"]);
});

test("BUG-104: a protected file that is not UTF-8 fails, whatever made it so; other files are not read", (t) => {
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`# Rules${RLO}\n`, "utf16le")]);
  const latin1 = Buffer.from([0x23, 0x20, 0xe9, 0x0a]);
  const dir = repo(t, { "CLAUDE.md": utf16, "AGENTS.md": latin1, "src/a.bin": Buffer.from([0xff, 0x00]) });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const notText = r.lines.filter((line) => line.includes(": not UTF-8 text")).map((line) => line.split(":")[0]).sort();
  assert.deepEqual(notText, ["AGENTS.md", "CLAUDE.md"], r.out);
});

test("BUG-104: a .gitattributes working-tree-encoding that checks CLAUDE.md out as UTF-16 fails", (t) => {
  const dir = repo(t, { "CLAUDE.md": `# Rules${RLO}\n` });
  git(dir, "add", "-A");
  git(dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x");
  write(dir, ".gitattributes", "CLAUDE.md working-tree-encoding=UTF-16LE-BOM\n");
  rmSync(join(dir, "CLAUDE.md"));
  git(dir, "checkout", "--", "CLAUDE.md");
  const bytes = readFileSync(join(dir, "CLAUDE.md"));
  if (bytes[0] !== 0xff || bytes[1] !== 0xfe) return t.skip("git here does not re-encode on checkout");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^CLAUDE\.md: not UTF-8 text/m);
});

test("BUG-108: UTF-16 or UTF-32 without a BOM, or a NUL byte in UTF-8, is not UTF-8 text", (t) => {
  const text = `# Rules${RLO} do x\n`;
  const utf32le = Buffer.concat([...text].map((c) => {
    const b = Buffer.alloc(4);
    b.writeUInt32LE(c.codePointAt(0));
    return b;
  }));
  const dir = repo(t, {
    "CLAUDE.md": Buffer.from(text, "utf16le"),
    "AGENTS.md": Buffer.from(text, "utf16le").swap16(),
    ".claude/rules/a.md": Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(text, "utf16le")]),
    ".claude/rules/b.md": utf32le,
    ".claude/rules/c.md": Buffer.from(`# Rules${ch(0)} do x\n`),
  });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const notText = r.lines.filter((line) => line.includes(": not UTF-8 text")).map((line) => line.split(":")[0]).sort();
  assert.deepEqual(notText, [".claude/rules/a.md", ".claude/rules/b.md", ".claude/rules/c.md", "AGENTS.md", "CLAUDE.md"], r.out);
});

test("BUG-108: a .gitattributes working-tree-encoding of UTF-16LE, without a BOM, fails", (t) => {
  const dir = repo(t, { "CLAUDE.md": `# Rules${RLO}\n` });
  git(dir, "add", "-A");
  git(dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x");
  write(dir, ".gitattributes", "CLAUDE.md working-tree-encoding=UTF-16LE\n");
  rmSync(join(dir, "CLAUDE.md"));
  git(dir, "checkout", "--", "CLAUDE.md");
  const bytes = readFileSync(join(dir, "CLAUDE.md"));
  if (bytes[0] !== 0x23 || bytes[1] !== 0x00) return t.skip("git here does not re-encode on checkout");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^CLAUDE\.md: not UTF-8 text/m);
});

test("BUG-109: a working-tree-encoding attribute on a protected file fails, whatever the file holds; on another file it does not", (t) => {
  const dir = repo(t, {
    ".gitattributes": "CLAUDE.md working-tree-encoding=UTF-16LE\nsrc/*.txt working-tree-encoding=UTF-16\n",
    "CLAUDE.md": "# Rules\n",
    "src/a.txt": "x\n",
  });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  const lines = r.lines.filter((line) => line.includes("working-tree-encoding"));
  assert.equal(lines.length, 1, r.out);
  assert.match(lines[0], /^CLAUDE\.md: \.gitattributes gives it working-tree-encoding=UTF-16LE/);
});

test("BUG-109: UTF-16 text with no NUL byte, checked out through working-tree-encoding, fails", (t) => {
  const dir = repo(t, { "CLAUDE.md": [0x4e2d, 0x5b57, 0x202e, 0x7b2c, 0x4e5d, 0x6b65].map(ch).join("") });
  git(dir, "add", "-A");
  git(dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "-m", "x");
  write(dir, ".gitattributes", "CLAUDE.md working-tree-encoding=UTF-16LE\n");
  rmSync(join(dir, "CLAUDE.md"));
  git(dir, "checkout", "--", "CLAUDE.md");
  if (readFileSync(join(dir, "CLAUDE.md")).length !== 12) return t.skip("git here does not re-encode on checkout");
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^CLAUDE\.md: \.gitattributes gives it working-tree-encoding=UTF-16LE/m);
});

test("BUG-110: an attribute on a symlinked folder's target path fails the file loaded through the link", (t) => {
  const dir = repo(t, { ".gitattributes": "shared/** working-tree-encoding=UTF-16LE\n", "shared/x/SKILL.md": "name: x\n" });
  mkdirSync(join(dir, ".claude"));
  try {
    symlinkSync(join("..", "shared"), join(dir, ".claude", "skills"), "dir");
  } catch (error) {
    if (error.code === "EPERM") return t.skip("this system cannot make a symlink");
    throw error;
  }
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^\.claude\/skills\/x\/SKILL\.md: \.gitattributes gives shared\/x\/SKILL\.md working-tree-encoding=UTF-16LE/m);
});

test("BUG-112: when git cannot read the attributes, the check fails and says so", (t) => {
  const dir = repo(t, { "CLAUDE.md": "# Rules\n" });
  const env = { GIT_ATTR_SOURCE: "no-such-tree" };
  if (spawnSync("git", ["check-attr", "working-tree-encoding", "--", "CLAUDE.md"], { cwd: dir, env: { ...process.env, ...env } }).status === 0) {
    return t.skip("this git ignores GIT_ATTR_SOURCE");
  }
  const r = check(dir, [dir], env);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^check-instructions: git could not read the files' attributes: /m);
});

test("R6.4: control characters other than tab, line feed and carriage return fail, one line each", (t) => {
  const esc = ch(0x1b);
  const dir = repo(t, { "CLAUDE.md": `a${esc}[8mhidden${esc}[0m\r\nb${ch(0x08)}\nc${ch(0x85)}\n\td${ch(0x0c)}\n` });
  const r = check(dir);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(reported(r).map((line) => line.split(": ")[0]), ["CLAUDE.md:1:2", "CLAUDE.md:1:12", "CLAUDE.md:2:2", "CLAUDE.md:3:2", "CLAUDE.md:4:3"]);
  assert.match(reported(r)[0], /^CLAUDE\.md:1:2: U\+001B /);
});

test("R6.4 friction: the kit's own scripts pass the check as an adopter's .claude/hooks copies", (t) => {
  const dir = repo(t, { "CLAUDE.md": "# Rules\n" });
  const scripts = readdirSync(BIN).filter((name) => name.endsWith(".mjs"));
  mkdirSync(join(dir, ".claude", "hooks"), { recursive: true });
  for (const name of scripts) copyFileSync(join(BIN, name), join(dir, ".claude", "hooks", name));
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, new RegExp(`ok \\(${scripts.length + 1} instruction files\\)`));
});
