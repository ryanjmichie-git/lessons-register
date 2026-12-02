# Claude Code: installing a user-level hook in `~/.claude/settings.json`

Read on 2026-12-02 from code.claude.com/docs (hooks, hooks-guide, settings, permissions,
debug-your-config, claude-directory). Needed by spec 04 (R4.2, R4.5). Already confirmed in
`claude-code-hooks.md` (exec form, `.exe`, `onFailure` v2.1.295+, `~` = `%USERPROFILE%`,
`CLAUDE_CONFIG_DIR`), `claude-code-precedence.md` §3, §8 and `claude-code-stop-hook.md` §6;
not repeated here.

## 1. Folder for user-level hook scripts

- Not found: no page names a folder such as `~/.claude/hooks/` for user-level scripts.
  The `~/.claude` directory reference lists `CLAUDE.md`, `settings.json`, `rules/`, `skills/`,
  `commands/`, `agents/`, `output-styles/`, `workflows/`, `themes/`, `projects/`,
  `agent-memory/` and no `hooks/` folder.
- Examples use a project folder: "Save it to `.claude/hooks/block-rm.sh` in your project"
  (hooks reference), with `"command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh"`.
- User-level examples put the hook in `~/.claude/settings.json` and write inline commands or
  log files under `~/.claude/`, e.g. `jq -r .tool_input.command >> ~/.claude/bash.log`
  (hooks guide). No user-level script file path is shown.
- Related: "There is no standalone hooks file for project or user config." and "Only plugins
  load a separate `hooks/hooks.json`." (debug-your-config.)
- URLs: https://code.claude.com/docs/en/claude-directory,
  https://code.claude.com/docs/en/hooks, https://code.claude.com/docs/en/hooks-guide,
  https://code.claude.com/docs/en/debug-your-config

## 2. Substituted variables, `~`, working directory

- Documented placeholders, all three: "`${CLAUDE_PROJECT_DIR}`: the project root where the
  session started." "`${CLAUDE_PLUGIN_ROOT}`: the plugin's installation directory".
  "`${CLAUDE_PLUGIN_DATA}`: the plugin's persistent data directory". No others are listed.
- "path placeholders like `${CLAUDE_PLUGIN_ROOT}` are substituted into `command` and into
  each `args` element as plain strings." So substitution applies to `args` as well as
  `command`.
- Not found: `${HOME}`, `~` and `${CLAUDE_CONFIG_DIR}` are not listed as substituted. The
  docs do not say whether `~` is expanded in exec form. They say exec form has no shell:
  "Claude Code resolves `command` as an executable on `PATH` and spawns it directly with
  `args` as the argument vector. There is no shell".
- Not found: a placeholder for the user config folder. `${CLAUDE_PROJECT_DIR}` in user
  settings still means the session's project root, not `~/.claude`.
- Working directory: "Handlers run in the current directory with Claude Code's
  environment." If it is gone, hooks run from "the directory the session started in, the
  project root, your home directory, or the system temp directory". The current directory
  is the session's, not the settings file's folder.
- Environment: "A hook process inherits the parent environment". Placeholders are also
  exported as env vars `CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`.
- Fact for the installer: the docs name no documented way to refer to the user config folder
  from `args` other than a literal path.
- URL: https://code.claude.com/docs/en/hooks

## 3. Validation, unknown fields, rewrites

- Unknown field inside a hook handler (such as `onFailure` before v2.1.295): Not found.
  The docs do not say whether it is ignored, drops the entry or rejects the file.
- Closest text, for an unknown hook event name only: "an earlier version such as v2.1.331
  opens each interactive terminal session with a warning dialog: `Unknown hook event
  "PreSkillShellCommand" was ignored`." (hooks reference.)
- Settings Warning: "only individual entries fail, such as a malformed permission rule or
  an unknown hook event name. Claude Code skips those values and keeps the rest of the file
  in effect." Settings Error: "a user, project, or local file has invalid JSON or a value
  the schema rejects." At the start of an interactive session Claude Code shows a dialog
  "that lets you fix the file with Claude's help, exit, or continue without the broken
  settings."
- `-p` run: no dialog; Claude Code "skips a broken user, project, or local file or its
  broken values and continues with the rest"; stderr says "These settings did not load, so
  nothing in them is in effect, including hooks, permission rules and sandbox settings".
- Strict JSON: "a `//` comment or a trailing comma is a syntax error".
- Published schema: yes, `"$schema": "https://json.schemastore.org/claude-code-settings.json"`.
  "The schema can lag behind the newest CLI releases, so a validation warning on a recently
  documented key doesn't mean your configuration is invalid."
- Inspect rejected entries: "To list settings entries Claude Code rejected, run `claude
  doctor`."
- UTF-8 BOM: Not found.
- Claude Code rewrites `~/.claude/settings.json`: yes. "It writes `~/.claude/settings.json`
  when you save a user setting, such as the theme." `/config` saves "Most options" there;
  `/model` "saves the value as your default for new sessions". "Yes, and don't ask again" on
  a Bash prompt writes to `.claude/settings.local.json`, not the user file (CLI).
  `/hooks` is "a read-only browser".
- Whether a rewrite keeps unknown keys, key order or formatting: Not found.
- Wrong-file warning: "`permissions`, `hooks`, and `env` belong in `~/.claude/settings.json`.
  These are two different files." (`~/.claude.json` is app state.)
- URLs: https://code.claude.com/docs/en/settings (sections "Edit a settings file", "Fix a
  broken settings file", "Find or create your settings files"),
  https://code.claude.com/docs/en/debug-your-config

## 4. What stops a user-level hook

- `disableAllHooks`: "To temporarily disable all hooks without removing them, set
  `"disableAllHooks": true` in your settings file." "a `"disableAllHooks": false` in a
  project's `.claude/settings.json` overrides a `true` in your user settings." Also
  `--settings '{"disableAllHooks": true}'` "takes precedence over project and local settings".
- Managed: "If an administrator has configured hooks through managed policy settings,
  `disableAllHooks` set in user, project, or local settings can't disable those managed
  hooks. Only `disableAllHooks` set at the managed settings level can disable managed hooks."
- `allowManagedHooksOnly` (managed settings): "Your user, project, local, and plugin hooks
  are blocked." Hooks from plugins force-enabled in managed `enabledPlugins` are exempt.
- `claude --safe-mode`: launches "with your customizations disabled", including "Skills,
  plugins, and hooks". Managed-settings hooks stay on.
- Settings file that fails validation: "These settings did not load, so nothing in them is
  in effect, including hooks" (see §3).
- Matcher mistakes: if `matcher` is an array, "none of that file's other hooks load either"
  under `PreToolUse`, `PermissionRequest`, `PreSkillShellCommand`. A matcher is "case-sensitive".
- Cloud sessions: "User and project local settings (`~/.claude/settings.json` ...): not
  read."
- Other keys that stop user hooks: Not found beyond the above.
- URLs: https://code.claude.com/docs/en/hooks, https://code.claude.com/docs/en/settings,
  https://code.claude.com/docs/en/debug-your-config

## 5. When a hook added to user settings takes effect

- Takes effect in the running session, without `/hooks` review or restart: "Claude Code
  watches your settings files and reloads them when they change, so it applies most edits to
  the running session without a restart, including edits to `permissions`, `hooks`".
  (settings, "When edits take effect".)
- "When you edit `settings.json`, the change takes effect in the running session after a
  brief file-stability delay ... You don't need to restart." (debug-your-config.)
- "Claude Code also loads a settings file you create mid-session if its folder existed when
  the session started." So for `~/.claude/` the folder must already exist.
- `/hooks`: read-only; "If `/hooks` still shows the old definition a few seconds after you
  save, run `/hooks` again to refresh the view." No review or approval step is described
  for user-level hooks.
- Hook event `ConfigChange` runs "for direct edits to settings files".
- `~/.claude/settings.json`: "Read at session start. Most edits apply to the running
  session." (claude-directory.)
- Exceptions: "Claude Code reads some keys only once, at session start"; the listed ones are
  `model` and `effortLevel`/`modelSettings`. `hooks` is listed as reloaded.
- URLs: https://code.claude.com/docs/en/settings#when-edits-take-effect,
  https://code.claude.com/docs/en/debug-your-config

## 6. Ask rules in user settings

- Syntax: "Read and Edit rules both use gitignore pattern syntax". `//path` is "Absolute path
  from filesystem root"; `~/path` is "Path from home directory". "A pattern like
  `/Users/alice/file` isn't an absolute path. The single leading slash anchors at the settings
  source, not the filesystem root."
- `Edit(//**/CLAUDE.md)`: the docs' own analogue is `Read(//**/.env)` = "any `.env` anywhere on
  the filesystem". The same pattern with `CLAUDE.md` is not shown; it follows from the table.
- Windows: "paths are normalized to POSIX form before matching. `C:\Users\alice` becomes
  `/c/Users/alice`, so use `//c/**/.env` to match `.env` files anywhere on that drive. To
  match across all drives, use `//**/.env`."
- `Edit(~/**/CLAUDE.md)`: Not found. `~/path` anchoring is documented (`Read(~/Documents/*.pdf)`),
  but no example combines `~/` with `**/`.
- User-settings anchor: "A deny rule such as `Read(/secrets/**)` in user settings blocks
  `~/.claude/secrets/**`"; to apply in every project, "use a `//` absolute path or a `~/`
  home-relative path".
- `Edit` rules "apply to all built-in tools that edit files" (Write, NotebookEdit included).
  `ask` rules apply right away; a bad tool name gives a startup warning.
- URL: https://code.claude.com/docs/en/permissions#read-and-edit

## Changed since

No earlier `docs/research/` file covered these questions; nothing contradicts them.
`claude-code-hooks.md` line 168 ("Edits to settings files reload in the running session")
is confirmed and now covers user settings and `hooks` by name.
