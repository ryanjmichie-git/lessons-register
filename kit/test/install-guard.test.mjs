// Tests for kit/bin/install-guard.mjs, the user-level install (R4.1 to R4.7). Every
// home folder is a temp folder whose name has spaces, and HOME and USERPROFILE point
// at a temp folder too, so no run can reach the real home folder (R4.6).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const INSTALL = join(here, "..", "bin", "install-guard.mjs");
const GUARD = join(here, "..", "bin", "guard-instructions.mjs");
const work = mkdtempSync(join(tmpdir(), "install guard "));
const profile = join(work, "fake profile");
mkdirSync(profile);
after(() => rmSync(work, { recursive: true, force: true }));

let n = 0;
function home() {
  n += 1;
  const dir = join(work, `home ${n}`);
  mkdirSync(dir);
  return dir;
}

const env = (extra = {}) => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT_|CLAUDE_CONFIG_DIR$)/i.test(key))),
  HOME: profile,
  USERPROFILE: profile,
  ...extra,
});

function install(args, extra) {
  const r = spawnSync(process.execPath, [INSTALL, ...args], { encoding: "utf8", env: env(extra) });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const config = (h) => join(h, ".claude");
const settingsFile = (h) => join(config(h), "settings.json");
const copyPath = (dir) => join(dir, "hooks", "lessons-register", "guard-instructions.mjs");
const entry = (copy) => ({ matcher: "Edit|Write|NotebookEdit", hooks: [{ type: "command", command: "node", args: [copy], onFailure: "block" }] });

function writeSettings(h, value) {
  mkdirSync(config(h), { recursive: true });
  writeFileSync(settingsFile(h), typeof value === "string" ? value : JSON.stringify(value, null, 2));
}
const readSettings = (h) => JSON.parse(readFileSync(settingsFile(h), "utf8"));
const backups = (h) => readdirSync(config(h)).filter((name) => /^settings\.json\..+\.bak$/.test(name));

// Every folder and file under the given folders, with each file's bytes: equal
// snapshots before and after a run mean the run wrote nothing.
const snapshot = (dirs) =>
  Object.fromEntries(
    dirs.flatMap((dir) =>
      readdirSync(dir, { recursive: true, withFileTypes: true }).map((e) => {
        const p = join(e.parentPath, e.name);
        return [p, e.isFile() ? readFileSync(p).toString("base64") : "folder"];
      }),
    ),
  );

const OTHER = {
  theme: "dark",
  permissions: { ask: ["Bash(git push *)"] },
  hooks: {
    PreToolUse: [
      { matcher: "Bash", hooks: [{ type: "command", command: "node", args: ["/opt/hooks/bash-log.mjs"] }] },
      { matcher: "Edit|Write", hooks: [{ type: "command", command: "my-check" }] },
      { matcher: "Write", hooks: [{ type: "command", command: "node", args: ["/opt/other/guard-instructions.mjs"] }] },
    ],
    Stop: [{ hooks: [{ type: "command", command: "npm", args: ["run", "verify"], timeout: 600 }] }],
  },
  model: "opus",
};

test("R4.1: with no flag it prints what would change and writes nothing", () => {
  const h = home();
  writeSettings(h, { theme: "dark" });
  const before = snapshot([h, profile]);
  const r = install(["--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(snapshot([h, profile]), before);
  assert.match(r.out, /dry run/i);
  assert.ok(r.out.includes(copyPath(config(h))), r.out);
  assert.ok(r.out.includes(JSON.stringify(entry(copyPath(config(h))))), r.out);
  assert.match(r.out, /settings\.json\..+\.bak/);
});

test("R4.1: a dry run creates no folder when there is no config folder yet", () => {
  const h = home();
  const r = install(["--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readdirSync(h), []);
});

test("R4.2: --apply copies the guard, backs up settings.json and adds one PreToolUse entry", () => {
  const h = home();
  writeSettings(h, { theme: "dark" });
  const original = readFileSync(settingsFile(h));
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  const copy = copyPath(config(h));
  assert.deepEqual(readFileSync(copy), readFileSync(GUARD));
  assert.deepEqual(readSettings(h), { theme: "dark", hooks: { PreToolUse: [entry(copy)] } });
  const [backup, ...more] = backups(h);
  assert.deepEqual(more, []);
  assert.deepEqual(readFileSync(join(config(h), backup)), original);
  assert.ok(r.out.includes(join(config(h), backup)), r.out);
});

test("R4.2: --apply with no config folder creates it and settings.json, with no backup", () => {
  const h = home();
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readSettings(h), { hooks: { PreToolUse: [entry(copyPath(config(h)))] } });
  assert.deepEqual(backups(h), []);
});

test("R4.2: --apply keeps every other hook, event and key as it was (merge)", () => {
  const h = home();
  writeSettings(h, OTHER);
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  const expected = structuredClone(OTHER);
  expected.hooks.PreToolUse.push(entry(copyPath(config(h))));
  assert.deepEqual(readSettings(h), expected);
  assert.deepEqual(Object.keys(readSettings(h)), Object.keys(OTHER));
});

test("R4.2: a UTF-8 BOM is dropped, not refused", () => {
  const h = home();
  writeSettings(h, '﻿{ "theme": "dark" }\n');
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.equal(readFileSync(settingsFile(h), "utf8")[0], "{");
  assert.equal(readSettings(h).theme, "dark");
});

test("R4.3: a second --apply changes nothing", () => {
  const h = home();
  writeSettings(h, OTHER);
  assert.equal(install(["--apply", "--home", h]).code, 0);
  const files = [settingsFile(h), copyPath(config(h))];
  const before = snapshot([h, profile]);
  const mtimes = files.map((f) => statSync(f).mtimeMs);
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(snapshot([h, profile]), before);
  assert.deepEqual(files.map((f) => statSync(f).mtimeMs), mtimes);
  assert.match(r.out, /unchanged/);
});

test("R4.3: --apply replaces an older kit entry and copy instead of adding a second", () => {
  const h = home();
  const copy = copyPath(config(h));
  const old = { matcher: "Edit|Write", hooks: [{ type: "command", command: "node", args: [copy] }] };
  writeSettings(h, { hooks: { PreToolUse: [old, OTHER.hooks.PreToolUse[0]] } });
  mkdirSync(dirname(copy), { recursive: true });
  writeFileSync(copy, "// an older guard\n");
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [OTHER.hooks.PreToolUse[0], entry(copy)]);
  assert.deepEqual(readFileSync(copy), readFileSync(GUARD));
});

test("R4.4: --remove takes out only the kit's entry and the copy, and keeps the backup", () => {
  const h = home();
  writeSettings(h, OTHER);
  assert.equal(install(["--apply", "--home", h]).code, 0);
  const r = install(["--remove", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readSettings(h), OTHER);
  assert.equal(existsSync(copyPath(config(h))), false);
  assert.equal(existsSync(dirname(copyPath(config(h)))), false);
  assert.equal(backups(h).length, 2, "one backup from --apply, one from --remove");
});

test("R4.4: apply then remove gives back a settings file without a hooks key", () => {
  const h = home();
  writeSettings(h, { theme: "dark" });
  assert.equal(install(["--apply", "--home", h]).code, 0);
  assert.equal(install(["--remove", "--home", h]).code, 0);
  assert.deepEqual(readSettings(h), { theme: "dark" });
});

test("R4.2: a backup never overwrites an earlier one", () => {
  const h = home();
  writeSettings(h, OTHER);
  const earlier = join(config(h), "settings.json.2026-01-01T00-00-00-000Z.bak");
  writeFileSync(earlier, "an earlier backup\n");
  const freeze = `data:text/javascript,${encodeURIComponent('Date.prototype.toISOString = () => "2026-01-01T00:00:00.000Z";')}`;
  const r = spawnSync(process.execPath, [`--import=${freeze}`, INSTALL, "--apply", "--home", h], { encoding: "utf8", env: env() });
  assert.equal(r.status, 1, r.stdout);
  assert.equal(readFileSync(earlier, "utf8"), "an earlier backup\n");
  assert.deepEqual(readSettings(h), OTHER);
});

test("R4.2: when the copy cannot be written, --apply leaves settings.json as it was", () => {
  const h = home();
  writeSettings(h, OTHER);
  writeFileSync(join(config(h), "hooks"), "a file where the hooks folder goes\n");
  const before = readFileSync(settingsFile(h));
  const r = install(["--apply", "--home", h]);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(readFileSync(settingsFile(h)), before);
});

test("R4.4: a group the kit's handler shares with another handler keeps that handler", () => {
  const h = home();
  const copy = copyPath(config(h));
  const mine = { type: "command", command: "my-check" };
  writeSettings(h, { hooks: { PreToolUse: [{ matcher: "Edit|Write", hooks: [mine, { type: "command", command: "node", args: [copy] }] }] } });
  assert.equal(install(["--apply", "--home", h]).code, 0);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [{ matcher: "Edit|Write", hooks: [mine] }, entry(copy)]);
  assert.equal(install(["--remove", "--home", h]).code, 0);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [{ matcher: "Edit|Write", hooks: [mine] }]);
});

test("R4.4: when settings.json cannot be written, --remove keeps the copy its entry names", { skip: process.getuid?.() === 0 && "root can write a read-only file" }, () => {
  const h = home();
  assert.equal(install(["--apply", "--home", h]).code, 0);
  chmodSync(settingsFile(h), 0o444);
  const r = install(["--remove", "--home", h]);
  chmodSync(settingsFile(h), 0o644);
  assert.equal(r.code, 1, r.out);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [entry(copyPath(config(h)))]);
  assert.ok(existsSync(copyPath(config(h))));
});

test("BUG-090: two spellings of one config folder share one entry, and --remove takes out the entry with the copy", (t) => {
  const h = home();
  const other = join(dirname(h), basename(h).toUpperCase());
  if (!existsSync(other)) return t.skip("this disk tells case apart, so the two spellings are two folders");
  writeSettings(h, OTHER);
  assert.equal(install(["--apply", "--home", h]).code, 0);
  assert.equal(install(["--apply", "--home", other]).code, 0);
  assert.equal(readSettings(h).hooks.PreToolUse.length, OTHER.hooks.PreToolUse.length + 1);
  const r = install(["--remove", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readSettings(h), OTHER);
  assert.equal(existsSync(copyPath(config(h))), false);
});

test("BUG-095: --remove keeps the copy while an entry under another spelling of the folder may still run it", () => {
  const h = home();
  const link = `${h} link`;
  symlinkSync(h, link, "junction");
  // The other spelling's handler sits second, in the last group, after the user's own.
  const viaLink = entry(copyPath(config(link))).hooks[0];
  const mine = { type: "command", command: "my-check" };
  writeSettings(h, { ...OTHER, hooks: { ...OTHER.hooks, PreToolUse: [...OTHER.hooks.PreToolUse, { matcher: "Edit|Write", hooks: [mine, viaLink] }] } });
  assert.equal(install(["--apply", "--home", h]).code, 0);
  const r = install(["--remove", "--home", h]);
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(copyPath(config(h))), "the entry left may still run the copy");
  assert.ok(r.out.includes(viaLink.args[0]), r.out);
  assert.deepEqual(readSettings(h).hooks.PreToolUse.at(-1), { matcher: "Edit|Write", hooks: [mine, viaLink] });
  const again = install(["--remove", "--home", link]);
  assert.equal(again.code, 0, again.out);
  assert.equal(existsSync(copyPath(config(h))), false);
  assert.deepEqual(readSettings(h).hooks.PreToolUse.at(-1), { matcher: "Edit|Write", hooks: [mine] });
});

test("BUG-098: when the copy is gone and an entry left still names it, --remove says every edit is blocked and exits 1", () => {
  const h = home();
  const link = `${h} link`;
  symlinkSync(h, link, "junction");
  assert.equal(install(["--apply", "--home", h]).code, 0);
  assert.equal(install(["--apply", "--home", link]).code, 0);
  rmSync(copyPath(config(h)));
  const r = install(["--remove", "--home", h]);
  assert.equal(r.code, 1, r.out);
  assert.ok(r.out.includes(copyPath(config(link))), r.out);
  assert.match(r.out, /every edit is blocked/);
});

test("BUG-096, BUG-099: a user's handler with a relative path is never taken as the kit's, and only may run the copy", () => {
  const h = home();
  const mine = { matcher: "Bash", hooks: [{ type: "command", command: "node", args: [join("hooks", "lessons-register", "guard-instructions.mjs")] }] };
  writeSettings(h, { hooks: { PreToolUse: [mine] } });
  const r = spawnSync(process.execPath, [INSTALL, "--apply", "--home", h], { cwd: config(h), encoding: "utf8", env: env() });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [mine, entry(copyPath(config(h)))]);
  const removed = install(["--remove", "--home", h]);
  assert.equal(removed.code, 0, removed.out);
  assert.deepEqual(readSettings(h).hooks.PreToolUse, [mine]);
  assert.match(removed.out, /may run it/);
});

test("R4.4: --remove with nothing installed says so and writes nothing", () => {
  const h = home();
  writeSettings(h, OTHER);
  const before = snapshot([h, profile]);
  const r = install(["--remove", "--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(snapshot([h, profile]), before);
  assert.match(r.out, /nothing to remove/i);
});

const MALFORMED = [
  ["not JSON", '{ "theme": "dark", }'],
  ["null", "null"],
  ["an array", "[]"],
  ["hooks is not an object", JSON.stringify({ hooks: "none" })],
  ["PreToolUse is not a list", JSON.stringify({ hooks: { PreToolUse: { matcher: "Edit" } } })],
];

test("R4.5: a malformed settings.json is refused in every mode, and nothing is written", () => {
  for (const [what, text] of MALFORMED) {
    for (const mode of [[], ["--apply"], ["--remove"]]) {
      const h = home();
      writeSettings(h, text);
      mkdirSync(dirname(copyPath(config(h))), { recursive: true });
      writeFileSync(copyPath(config(h)), "// a copy --remove must keep\n");
      const before = snapshot([h, profile]);
      const r = install([...mode, "--home", h]);
      assert.equal(r.code, 1, `${what} ${mode}: ${r.out}`);
      assert.ok(r.err.includes(settingsFile(h)), `${what} ${mode}: ${r.err}`);
      assert.deepEqual(snapshot([h, profile]), before, `${what} ${mode}`);
    }
  }
});

test("R4.6: a bad command line prints usage and writes nothing", () => {
  const h = home();
  const before = snapshot([h, profile]);
  for (const args of [["--apply", "--remove", "--home", h], ["--bogus", "--home", h], ["--home"], ["--home", "--apply"], ["--home", ""], ["--apply", "--apply", "--home", h]]) {
    const r = install(args);
    assert.equal(r.code, 1, `${args}: ${r.out}`);
    assert.match(r.err, /Usage/, args.join(" "));
  }
  assert.deepEqual(snapshot([h, profile]), before);
});

test("R4.6: without --home it uses CLAUDE_CONFIG_DIR, and --home beats it", () => {
  const dir = join(work, "config dir");
  const r = install(["--apply"], { CLAUDE_CONFIG_DIR: dir });
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "settings.json"), "utf8")), { hooks: { PreToolUse: [entry(copyPath(dir))] } });
  assert.match(r.out, /CLAUDE_CONFIG_DIR/);
  const h = home();
  const before = snapshot([dir]);
  assert.equal(install(["--apply", "--home", h], { CLAUDE_CONFIG_DIR: dir }).code, 0);
  assert.ok(existsSync(settingsFile(h)));
  assert.deepEqual(snapshot([dir]), before);
  assert.equal(existsSync(join(profile, ".claude")), false);
});

test("R4.6: with neither --home nor CLAUDE_CONFIG_DIR it uses the home folder", () => {
  // Only run it once the child's home folder is known to be the fake profile.
  const seen = spawnSync(process.execPath, ["-p", "require('node:os').homedir()"], { encoding: "utf8", env: env() });
  assert.equal(seen.stdout.trim(), profile);
  const r = install(["--apply"]);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(readSettings(profile), { hooks: { PreToolUse: [entry(copyPath(config(profile)))] } });
  rmSync(config(profile), { recursive: true });
});

test("R4.7: the output says Cursor is not wired, in every mode", () => {
  const h = home();
  for (const mode of [[], ["--apply"], ["--remove"]]) {
    const r = install([...mode, "--home", h]);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /Cursor.*not wired/, mode.join(" "));
  }
});

test("a settings file that sets disableAllHooks is named in the output", () => {
  const h = home();
  writeSettings(h, { disableAllHooks: true });
  const r = install(["--home", h]);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /disableAllHooks/);
});

const hookInput = (cwd, file) =>
  JSON.stringify({
    session_id: "test",
    transcript_path: join(cwd, "t.jsonl"),
    cwd,
    permission_mode: "default",
    hook_event_name: "PreToolUse",
    tool_name: "Edit",
    tool_input: { file_path: file, old_string: "a", new_string: "b" },
    tool_use_id: "toolu_test",
  });

test("end to end: the written entry, run with no shell, asks before edits to CLAUDE.md, the settings and the copy", () => {
  const h = home();
  assert.equal(install(["--apply", "--home", h]).code, 0);
  const [handler] = readSettings(h).hooks.PreToolUse.at(-1).hooks;
  const folder = join(h, "notes");
  mkdirSync(folder);
  for (const file of [join(folder, "CLAUDE.md"), settingsFile(h), handler.args[0]]) {
    const r = spawnSync(handler.command, handler.args, { cwd: folder, input: hookInput(folder, file), encoding: "utf8", env: env() });
    assert.equal(r.status, 0, `${file}: ${r.error ?? r.stderr}`);
    assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask", file);
  }
});
