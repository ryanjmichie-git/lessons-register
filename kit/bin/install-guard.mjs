#!/usr/bin/env node
// User-level install of the guard. Copies guard-instructions.mjs into the user's
// Claude Code config folder and adds one PreToolUse entry for it to the settings.json
// there, so the guard runs in every folder, git or not. With no flag it is a dry run:
// it prints what would change and writes nothing.
//
//   node install-guard.mjs [--apply | --remove] [--home <dir>]

import { constants, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), "guard-instructions.mjs");
const USAGE = "Usage: node install-guard.mjs [--apply | --remove] [--home <dir>]";
const CURSOR = 'Cursor: not wired. Its hooks do not enforce "ask" (see docs/LIMITATIONS.md).';

function parseArgs(argv) {
  let mode = "dry run";
  let home;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if ((arg === "--apply" || arg === "--remove") && mode === "dry run") mode = arg.slice(2);
    else if (arg === "--home" && home === undefined && argv[i + 1] && !argv[i + 1].startsWith("--")) home = argv[(i += 1)];
    else throw new Error(USAGE);
  }
  return { mode, home };
}

// CLAUDE_CONFIG_DIR moves every ~/.claude path; --home wins so a test never reaches it.
function configFolder(home) {
  if (home !== undefined) return [path.resolve(home, ".claude"), "from --home"];
  if (process.env.CLAUDE_CONFIG_DIR) return [path.resolve(process.env.CLAUDE_CONFIG_DIR), "from CLAUDE_CONFIG_DIR"];
  return [path.join(homedir(), ".claude"), "in the home folder"];
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function readSettings(file) {
  if (!existsSync(file)) return undefined;
  let settings;
  try {
    settings = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`${file} is not valid JSON (${error.message}). Fix it and run this again. Nothing was written.`);
  }
  let problem = "";
  if (!isObject(settings)) problem = "it is not a JSON object";
  else if ("hooks" in settings && !isObject(settings.hooks)) problem = '"hooks" is not an object';
  else if (settings.hooks && "PreToolUse" in settings.hooks && !Array.isArray(settings.hooks.PreToolUse)) problem = '"hooks.PreToolUse" is not a list';
  if (problem) throw new Error(`${file}: ${problem}. Fix it and run this again. Nothing was written.`);
  return settings;
}

const entryFor = (copy) => ({ matcher: "Edit|Write|NotebookEdit", hooks: [{ type: "command", command: "node", args: [copy], onFailure: "block" }] });
// Windows and macOS disks ignore case by default: c:\Users and C:\Users are one folder.
const pathKey = (p) => (process.platform === "win32" || process.platform === "darwin" ? path.resolve(p).toLowerCase() : path.resolve(p));
// Only an absolute path: Claude Code runs a relative one from the session's folder.
const isKit = (handler, copy) => typeof handler?.args?.[0] === "string" && path.isAbsolute(handler.args[0]) && pathKey(handler.args[0]) === pathKey(copy);
// A handler that may run the copy through another spelling of its folder (a junction, an
// 8.3 name, \\?\): every copy's path ends this way.
const runsACopy = (handler) => typeof handler?.args?.[0] === "string" && handler.args[0].replaceAll("\\", "/").toLowerCase().endsWith("hooks/lessons-register/guard-instructions.mjs");
const hasKit = (group, copy) => Array.isArray(group?.hooks) && group.hooks.some((handler) => isKit(handler, copy));

// The PreToolUse groups without the kit's handlers; a group left with none is dropped.
function withoutKit(groups, copy) {
  return groups.flatMap((group) => {
    if (!hasKit(group, copy)) return [group];
    const hooks = group.hooks.filter((handler) => !isKit(handler, copy));
    return hooks.length > 0 ? [{ ...group, hooks }] : [];
  });
}

function installed(settings, copy) {
  const hooks = settings.hooks ?? {};
  return { ...settings, hooks: { ...hooks, PreToolUse: [...withoutKit(hooks.PreToolUse ?? [], copy), entryFor(copy)] } };
}

function removed(settings, copy) {
  const groups = settings.hooks?.PreToolUse ?? [];
  if (!groups.some((group) => hasKit(group, copy))) return settings;
  const kept = withoutKit(groups, copy);
  const { PreToolUse, ...otherEvents } = settings.hooks;
  const hooks = kept.length > 0 ? { ...settings.hooks, PreToolUse: kept } : otherEvents;
  if (Object.keys(hooks).length > 0) return { ...settings, hooks };
  const { hooks: _, ...rest } = settings;
  return rest;
}

function run(argv) {
  const { mode, home } = parseArgs(argv);
  const [config, from] = configFolder(home);
  const file = path.join(config, "settings.json");
  const copy = path.join(config, "hooks", "lessons-register", "guard-instructions.mjs");
  const settings = readSettings(file);
  const before = settings ?? {};
  const after = mode === "remove" ? removed(before, copy) : installed(before, copy);
  const changed = settings === undefined ? mode !== "remove" : JSON.stringify(after) !== JSON.stringify(before);
  const backup = settings !== undefined && changed ? `${file}.${new Date().toISOString().replace(/[:.]/g, "-")}.bak` : undefined;
  const save = () => {
    if (!changed) return;
    if (backup) copyFileSync(file, backup, constants.COPYFILE_EXCL);
    mkdirSync(config, { recursive: true });
    writeFileSync(file, `${JSON.stringify(after, null, 2)}\n`);
  };
  const lines = [];

  // An entry must never name a missing script (with onFailure "block", that would block
  // every edit): --apply writes the copy before the entry; --remove writes the settings
  // first, and keeps the copy while any handler left may still run it.
  if (mode === "remove") {
    const hadCopy = existsSync(copy);
    save();
    const left = (after.hooks?.PreToolUse ?? []).flatMap((group) => (Array.isArray(group?.hooks) ? group.hooks : [])).filter(runsACopy);
    const deleted = hadCopy && left.length === 0;
    if (deleted) {
      rmSync(copy);
      if (readdirSync(path.dirname(copy)).length === 0) rmdirSync(path.dirname(copy));
    }
    // A copy deleted by hand can leave such an entry naming a missing script.
    const blocking = left.find((handler) => handler.onFailure === "block" && path.isAbsolute(handler.args[0]) && !existsSync(handler.args[0]));
    lines.push(
      deleted ? "Removed the guard." : changed ? "Removed the entry." : "Nothing to remove.",
      `Config folder: ${config} (${from})`,
      `Guard: ${copy} (${deleted ? "removed" : hadCopy ? `kept: ${left[0].args[0]} may run it` : "not there"})`,
      `Settings: ${file} (${changed ? "entry removed" : "no entry"})`,
    );
    if (blocking) {
      lines.push(`Blocked: every edit is blocked while an entry runs ${blocking.args[0]}, which is not there. Run --apply to put the copy back, or take that entry out of ${file}.`);
      process.exitCode = 1;
    }
  } else {
    const guard = readFileSync(GUARD);
    const copyState = !existsSync(copy) ? "new" : readFileSync(copy).equals(guard) ? "unchanged" : "updated";
    const hadEntry = (before.hooks?.PreToolUse ?? []).some((group) => hasKit(group, copy));
    const settingsState = settings === undefined ? "created" : !changed ? "unchanged" : hadEntry ? "entry updated" : "entry added";
    if (mode === "apply") {
      if (copyState !== "unchanged") {
        mkdirSync(path.dirname(copy), { recursive: true });
        copyFileSync(GUARD, copy);
      }
      save();
    }
    const header = {
      "dry run": "Dry run: nothing is written. Run again with --apply to install, or --remove to uninstall.",
      apply: copyState === "unchanged" && !changed ? "Already installed; nothing changed." : "Installed the guard.",
    }[mode];
    lines.push(header, `Config folder: ${config} (${from})`, `Guard: ${copy} (${copyState})`, `Settings: ${file} (${settingsState})`, `Entry: ${JSON.stringify(entryFor(copy))}`);
    if (before.disableAllHooks === true) lines.push('Note: this settings file sets "disableAllHooks": true, so none of its hooks run, the guard included.');
  }
  lines.push(`Backup: ${backup ?? "none"}`, CURSOR);
  return lines;
}

try {
  process.stdout.write(`${run(process.argv.slice(2)).join("\n")}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
