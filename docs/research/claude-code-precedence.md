# Claude Code: precedence and matching rules

Read on 2026-12-01. Sources: official Claude Code docs only (code.claude.com/docs).
Pages were read through a page-fetch tool that returns processed text, so each quote
is the wording as returned, not checked against the raw page. Facts only.
Changed since: no earlier `docs/research/` file covered this topic.

Pages: skills, sub-agents, hooks, permissions, permission-modes, settings, memory,
plugins, plugins/loading, tools-reference (extra page, for the PowerShell tool).
The hooks page was read to character 200000 of about 302000; the rest was not read.

## 1. Skills and commands that share a name

- Pairwise rule only. No full ranking is given for the three levels, and plugins are not ranked (see below).
  > "Enterprise over personal, and personal over project."
  The page adds that with `deploy` in both `~/.claude/skills/` and the project `.claude/skills/`, `/deploy` runs the personal one.
- Skill vs `.claude/commands/` file of the same name: the skill runs.
  > "A skill and a file in `.claude/commands/`" | "The skill"
- Plugin skills do not collide. 
  > "Both load, because plugin skills are namespaced as `/plugin-name:skill-name`"
- `disable-model-invocation: true`:
  > "Set to `true` to prevent Claude from automatically loading this skill."
  The invocation table row: you can invoke: Yes; Claude can invoke: "Not on its own"; "Description not in context, full skill loads when invoked." If Claude tries anyway, Claude Code blocks the call unless the user's message names `/name` as a separate word.
  The page also says it prevents preloading into subagents and firing from a session-scoped scheduled task.
- URL: https://code.claude.com/docs/en/skills

## 2. Subagents that share a name

> "When multiple subagents share the same name, Claude Code uses the one from the higher-priority location."

Priority, highest first: 1 managed settings, 2 `--agents` CLI flag, 3 `.claude/agents/`
(project), 4 `~/.claude/agents/` (user), 5 a plugin's `agents/` directory.
URL: https://code.claude.com/docs/en/sub-agents

## 3. Hooks registered in more than one place

- All matching hooks run, in parallel (not in order).
  > "When an event fires, its matching hooks run in parallel."
  If more than 12 are prompt or agent hooks, 12 run at once and the rest start as others finish.
- Levels merge.
  > "Hook entries merge across settings levels rather than replacing each other"
- De-duplication:
  > "If you define the same handler in more than one settings file, it runs once. A plugin's or skill's copy of the same handler stays separate."
- PreToolUse, hooks disagree:
  > "precedence is `deny` > `defer` > `ask` > `allow`."
- `defer` needs non-interactive `-p` mode; in an interactive session the hook result is ignored with a warning.
- Rules still apply to hook output: "Deny and ask rules are still evaluated regardless of what the hook returns".
- Two enabled plugins with the same manifest name: only one registers its `hooks/hooks.json` hooks (plugins/loading, "Hooks when two enabled plugins share a name").
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/plugins/loading

## 4. Permission rule evaluation and merging

- Order:
  > "Rules are evaluated in order: deny, then ask, then allow. The first match in that order determines the outcome"
- Specificity does not change order. A matching ask rule prompts even when a narrower allow rule matches:
  > "a matching ask rule prompts even when a more specific allow rule also matches the same call."
- Merging: rule lists from every settings level and from command-line arguments are combined.
  > "Claude Code combines the lists instead of picking one"
  Exception noted on the permissions page: allow rules in the committed project file wait for workspace trust; `deny` and `ask` apply right away.
- Across scopes a deny always beats an allow: "a user-level deny blocks a project-level allow".
- A settings page FAQ says an allow saved to the local file "doesn't outrank an `ask` rule from a project or managed file".
- URLs: https://code.claude.com/docs/en/permissions ; https://code.claude.com/docs/en/settings

## 5. Ask rules by mode; hook "ask"; auto-mode allow-rule drops

- Ask rules, all modes. The permission-modes page lists, under "Actions no mode auto-approves":
  > "Tools matched by an explicit ask rule"
  It says this holds "in any mode, including `bypassPermissions`".
- default, acceptEdits, plan: no mode-specific text on ask rules. Only the general statement above.
- auto: content-scoped ask rules prompt.
  > "Ask rules that match on a command's content, such as `Bash(git push *)`, fall back to a permission prompt"
  Permissions page: an ask rule like `Bash(git clean *)` "still prompts you for `cd /tmp && git clean -f`... even in auto mode".
- dontAsk: ask rules are denied, not prompted.
  > "Claude Code denies calls matching your explicit `ask` rules."
- bypassPermissions: "Explicit ask rules and recognized `rm` and `rmdir` critical-path removals still prompt."
- Hook `"ask"` with a matching allow rule: not stated directly for that pairing. The permissions page says:
  > "a matching ask rule still prompts even when the hook returned `"allow"` or `"ask"`"
  A hook `"allow"` "skips the permission prompt, except for actions no mode auto-approves". `"ask"` "prompts the user to confirm."
- Hook `"ask"` in auto mode:
  > "a PreToolUse hook's `"ask"` normally sends the tool call to the permission prompt, and the classifier doesn't decide it."
  Exceptions: calls that also hit protected paths or sandbox escapes (classifier can deny before any prompt); `SubagentHandback` calls (no prompt).
- Allow rules dropped on entering auto mode (categories as listed; the page says "including", so the list may not be exhaustive):
  1. Blanket `Bash(*)` or `PowerShell(*)`
  2. Wildcarded interpreters, like `Bash(python*)`
  3. A wrapper followed only by a wildcard, like `Bash(timeout *)`
  4. Shell rules that start with a wildcard, like `Bash(* --version)`
  5. Some wildcarded paths, like `Bash($HOME/bin/*)` or `PowerShell(C:\tools\x.exe *)`
  6. Package-manager run commands
  7. `Agent` allow rules
  8. `Monitor` allow rules
  > "Narrow rules like `Bash(npm test)` stay in effect. Claude Code restores the dropped rules when you leave auto mode."
- Settings page: `permissions.defaultMode` values `auto` and `bypassPermissions` "don't take effect from project or local settings".
- URLs: https://code.claude.com/docs/en/permission-modes ; https://code.claude.com/docs/en/permissions ; https://code.claude.com/docs/en/hooks

## 6. PowerShell tool on Windows

- Rule form: same shape as Bash.
  > "PowerShell permission rules use the same shape as Bash rules, and a bare `PowerShell` or `PowerShell(*)` matches every command."
  Examples on the page: `PowerShell(Get-ChildItem *)`, `PowerShell(git commit *)`, `PowerShell(Remove-Item *)`. Matching is case-insensitive; cmdlet aliases are canonicalized (`Get-ChildItem` also matches `gci`, `ls`, `dir`).
  The tools-reference page also lists `PowerShell(git push *)` as an example deny rule.
- Do Bash rules apply to PowerShell calls: no.
  > "a `Bash` rule doesn't restrict the PowerShell tool, which has its own permission rules."
- Side effect (tools-reference): on Windows with Git Bash installed, a Bash deny rule, scoped or bare, "also turns the PowerShell tool off for the session" unless `CLAUDE_CODE_USE_POWERSHELL_TOOL=1` is set or a scoped `PowerShell` rule exists in a settings file.
- Availability: enabled automatically on Windows without Git Bash. With Git Bash, on by default for claude.ai and Console accounts. On Windows without Git Bash, Claude Code does not register the Bash tool at all.
- Hook matchers:
  > "Match `Bash|PowerShell` in hooks that inspect shell commands, so they cover both tools"
  A hook matching only `Bash` never fires where only PowerShell exists. An `if` rule names one tool, so each tool needs its own handler. PreToolUse hooks get the command in `tool_input.command`.
- URLs: https://code.claude.com/docs/en/permissions ; https://code.claude.com/docs/en/tools-reference ; https://code.claude.com/docs/en/hooks

## 7. Bash rule matching

- Trailing ` *` also matches the bare command.
  > "A `*` at the end, with a space before it, also matches the bare command."
  Only when the trailing `*` is the rule's only wildcard (`Bash(* --help *)` does not match `npm --help`). The space is part of the rule: `Bash(ls *)` does not match `lsof`; `Bash(ls*)` does. `:*` suffix is equivalent to ` *`.
- Text before the first `*`:
  > "Claude Code matches everything before the first `*` as written"
  The docs give no example with flags in a different order. Their table shows `Bash(git log * main)` does not match `git log main` and `Bash(git * main)` matches `git push origin main`. Whether `Bash(git push --force *)` matches `git push origin main --force` is not stated; the literal prefix `git push --force` is not at the start of that command.
- Compound commands: recognized separators `&&`, `||`, `;`, `|`, `|&`, `&`, newlines.
  > "Every subcommand must be allowed for a compound command to run without a prompt"
  Deny and ask rules apply "when any subcommand matches them", including inside subshells, command substitutions and loop bodies.
- Wrappers stripped before matching: `timeout`, `time`, `nice`, `nohup`, `stdbuf`, `command`, `builtin`, `noglob`, bare `xargs`. `npx`, `docker exec` and similar are not stripped. Leading known-safe env assignments are stripped for allow; deny and ask match past any leading assignment.
- Redirects and file commands:
  > "Claude Code checks the redirect target against your file rules as if Claude wrote or read that file directly"
  Output redirects (`>`, `>>`, `2>`) check `Edit` allow and deny rules, protected paths and working directories; a target starting with `~` or containing a glob "needs your approval". Input redirects (`<`) check `Read` rules (v2.1.257+). `tee` targets are checked (v2.1.269+).
  Read and Edit deny rules also apply to recognized commands: "`cat`, `head`, `tail`, `sed`, and `tee`".
- Not covered:
  > "They don't apply to arbitrary subprocesses that read or write files indirectly, like a Python or Node script that opens files itself."
  Also not covered: a command that reads without naming files (`grep -r pattern .`). Different invocation forms are not matched: `Bash(git push *)` does not stop `git -C . push origin main`; `Bash(rm *)` does not stop `/bin/rm -rf build/` or `bash -c 'rm -rf build/'`. The page says deny/ask rules are not "a security boundary around the program"; it points to sandboxing and PreToolUse hooks.
- URL: https://code.claude.com/docs/en/permissions

## 8. Edit rule path syntax

- Gitignore syntax, four forms:
  - `//path`: absolute path from filesystem root.
  - `~/path`: path from the home directory.
  - `/path`: "Path relative to the settings source".
  - `path` or `./path`: relative to the current directory.
- Single leading slash:
  > "The single leading slash anchors at the settings source, not the filesystem root."
  Project settings (`.claude/settings.json`) and local settings: `<primary working directory>/path`. User settings (`~/.claude/settings.json`): `~/.claude/path`. `--settings <file>`: directory of that file.
- The page's example: `Read(~/.zshrc)` reads the home directory's `.zshrc`. A user-settings rule meant to apply in every project should use `//` or `~/`.
- Windows: paths are normalized to POSIX form (`C:\Users\x` becomes `/c/Users/x`); use `//c/**/.env` for a drive.
- Which tools Edit covers:
  > "`Edit` rules apply to all built-in tools that edit files."
  `Write(path)`, `NotebookEdit(path)` and `MultiEdit(path)` rules with a path other than `*` are accepted but do not match; "use `Edit(docs/**)` in place of `Write(docs/**)`". A path-less `Edit(*)` allow covers working directories only; a bare `Edit` also covers outside them.
  A `Read` deny also blocks Edit and Write on the path (v2.1.228+ for Write) but "NotebookEdit isn't covered".
- Not found: no sentence says `Edit(~/...)` behaves differently in project vs user settings; the `~/` form is documented as home-relative with no per-source caveat.
- URL: https://code.claude.com/docs/en/permissions

## 9. enabledPlugins precedence

- Six sources, lowest to highest: `--add-dir`, user, project, local, flag (`--settings`), managed.
  > "For each plugin id, the value that applies is the one from the highest-precedence source that mentions the id."
- A `false` in local settings overrides a `true` in a lower source. The page's own example is a project `true` overridden by `false` in `.claude/settings.local.json`:
  > "set the id to `false` in `.claude/settings.local.json`, which has higher precedence than the project file."
  By the merge rule, local also outranks user. The page gives no example that names user `true` plus local `false`.
- Managed `true` force-enables and `false` blocks; no other source overrides.
- Id form `<name>@<marketplace>`, value `true` or `false`.
- Settings page confirms generic order: managed, command line, project local, shared project, user.
- The settings-reference `enabledPlugins` entry was not read (page truncated at 100000 of 470000 characters); the plugins/loading page was used.
- URLs: https://code.claude.com/docs/en/plugins/loading ; https://code.claude.com/docs/en/settings

## 10. Command hooks in exec form

- `args` selects exec form.
  > "A command hook runs as exec form when `args` is set, and shell form when `args` is omitted."
- Process start:
  > "Claude Code resolves `command` as an executable on `PATH` and spawns it directly with `args` as the argument vector. There is no shell"
- Placeholders:
  > "path placeholders like `${CLAUDE_PLUGIN_ROOT}` are substituted into `command` and into each `args` element as plain strings."
  `${CLAUDE_PROJECT_DIR}` appears in the page's Windows example inside `args` (`"${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.ps1"`) and is listed with the path placeholders. The sentence quoted above names `CLAUDE_PLUGIN_ROOT` only.
- Shell form on Windows:
  > "`sh -c` on macOS and Linux, Git Bash on Windows, or PowerShell when Git Bash isn't installed."
  The `shell` field "Defaults to `"bash"`, or to `"powershell"` on Windows when Git Bash isn't installed."
- URL: https://code.claude.com/docs/en/hooks

## 11. Auto memory

- Location:
  > "Each project gets its own memory directory at `~/.claude/projects/<project>/memory/`."
  `<project>` derives from the git repository, so worktrees and subdirectories share one directory. Override with `autoMemoryDirectory` (read from user, project, local, policy or `--settings`).
- Loaded at session start:
  > "the first 200 lines or 25KB of `MEMORY.md`, whichever comes first, load at session start."
  Topic files are not loaded at start (Claude moves detailed notes into them).
- Off switch: on by default in local sessions. `/memory` toggle saves `autoMemoryEnabled` to user settings; set `"autoMemoryEnabled": false` in project settings for one project; env var `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`.
- URL: https://code.claude.com/docs/en/memory

## Not found

- Full ranking of enterprise, personal, project and plugin skills in one list (only pairwise rules; plugin skills are namespaced).
- Whether hook-matching order matters for PreToolUse beyond the `deny > defer > ask > allow` rule (hooks run in parallel).
- Ask-rule behavior stated per mode for default, acceptEdits and plan.
- Whether `Bash(git push --force *)` matches `git push origin main --force` (not stated).
- An explicit example of user `true` overridden by local `false` for `enabledPlugins`.
