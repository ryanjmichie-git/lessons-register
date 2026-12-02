# Claude Code: PreToolUse hooks for file-edit guards

Read on 2026-12-02. Sources: official Claude Code docs only (code.claude.com/docs).
Pages were read through a page-fetch tool that returns processed text, so each quote
is the wording as returned, not checked against the raw page. Facts only.
Changed since: `docs/research/README.md` ("Already confirmed") and `claude-code-precedence.md`
are confirmed except where a "Changed since" line says otherwise.

Pages: hooks (chars 0 to 300000 of about 301739, in three reads), hooks-guide,
tools-reference (searched, not fully read), permission-modes (0 to 100000 of 122224),
permissions, settings, memory (partly, through a saved copy), claude-directory,
agent-sdk/typescript (0 to 300000 of about 340000). One secondary note: the
`NotebookEdit` field names come from the Agent SDK reference, not the hooks page.

## 1. PreToolUse stdin JSON

- Common fields: `session_id`, `prompt_id`, `transcript_path`, `cwd`, `scratchpad_dir`, `permission_mode`, `effort`, `hook_event_name`.
  > "In addition to the common input fields, PreToolUse hooks receive `tool_name`, `tool_input`, and `tool_use_id`."
  The SDK type also lists an optional `mcp_server` (MCP provenance).
- `tool_input` fields:
  - `Write`: `file_path`, `content`.
  - `Edit`: `file_path`, `old_string`, `new_string`, `replace_all`.
  - `NotebookEdit`: `notebook_path`, `cell_id`, `new_source`, `cell_type`, `edit_mode` (`replace`, `insert`, `delete`). Source is the SDK `NotebookEditInput` type; the hooks page text read did not show it.
  - `MultiEdit`: not found. It is not in the tools-reference tool list and not in the SDK input types.
- Paths:
  > "For the file tools `Write`, `Edit`, and `Read`, `tool_input.file_path` is always absolute."
  `NotebookEdit` is not named in that sentence; whether `notebook_path` is always absolute is not stated.
  > "Claude Code expands `~` and relative paths before hooks run"
- Windows form:
  > "On Windows, the path arrives with backslash separators"
  The page's example is `"file_path": "C:\\project\\src\\index.ts"`. Drive-letter case: not stated.
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/agent-sdk/typescript

## 2. Built-in tools that write or edit files

- `Edit`: "Makes targeted edits to specific files." `Write`: "Creates or overwrites files." `NotebookEdit`: "Modifies Jupyter notebook cells."
- No other file-writing tool is listed in the tools-reference rows found. `MultiEdit` does not appear in the page's tool list.
- Shell tools (`Bash`, `PowerShell`) can also write files; see precedence file §6 and §7.
- Permission rules: `Edit(...)` covers all three (tools-reference: "Edit, Write, NotebookEdit"); see precedence §8.
- The hooks page matcher list names `Bash`, `PowerShell`, `Edit`, `Write`, `Read`, `Glob`, `Grep`, `Agent`, `Workflow`, `WebFetch`, `WebSearch`, `AskUserQuestion`, `ExitPlanMode` and MCP tools; it does not list `NotebookEdit` there.
- URL: https://code.claude.com/docs/en/tools-reference

## 3. PreToolUse output and exit codes

- Shape:
  ```json
  {"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"..."}}
  ```
  > `hookSpecificOutput` "requires a `hookEventName` field set to the event name."
- `permissionDecision` values: `allow`, `deny`, `ask`, `defer`.
  > `"ask"`: "prompts the user to confirm."
  > `"deny"`: "prevents the tool call."
  Precedence across hooks: `deny` > `defer` > `ask` > `allow` (precedence §3). Optional `updatedInput` replaces the whole input object.
- Reason, who sees it:
  > "For `"ask"`, shown to the user in the permission prompt."
  > "For `"deny"`, shown to Claude."
  For `allow` and `defer` it goes to the debug log only. So ask: user; deny: Claude. Whether the user also sees a deny reason: not found.
- Exit 0:
  > "Success. Claude Code applies any JSON output fields your hook printed, and the action goes ahead unless those fields block or deny it."
- Exit 2: blocks the tool call; stderr is the reason.
  > "Even a `permissionDecision` of `"allow"` doesn't let the action through."
  Valid JSON on exit 2 is still read, but cannot unblock. If the JSON carries a blocking decision, its reason is used instead of stderr. Invalid JSON on exit 2: the call is still blocked.
- Other non-zero (not 2): non-blocking failure; "The action goes ahead." This holds even if the hook printed `permissionDecision: "allow"` or `deny` JSON: the `onFailure` text says other codes count as a failure "even if it printed JSON that allows the action ... To return a JSON decision, exit 0". An exit-code table in the hooks page also says JSON fields "alone decide" for other codes; the two statements were not reconciled by the docs text read. For a `deny` returned with a non-0, non-2 exit: not found.
- Stdout JSON is therefore read on exit 0 and exit 2; for other codes see above.
- Empty stdout on exit 0:
  > "Exit code 0 with no output means the hook has no decision to report, so the tool call continues through the normal permission flow."
  Plain-text stdout is not a failure.
- URL: https://code.claude.com/docs/en/hooks

## 4. Failure handling, `onFailure`, timeouts

- Setting exists: `onFailure`, values `"continue"` or `"block"`, on `command`, `http`, `mcp_tool` hooks. Requires v2.1.295 or later (v2.1.328 for `mcp_tool`).
  > "With `"block"` set, a failure does what exit code 2 does on that event"
- Default:
  > "On most events, when a hook fails or times out, Claude Code still carries out the action."
- What counts as a failure: cannot start (script or executable missing); exit code other than 0 or 2; reaching `timeout`; JSON that cannot be parsed or fails schema validation.
- So without `onFailure: "block"`: crash, non-0/2 exit, timeout and invalid JSON all let the tool call proceed (through the normal permission flow). With it, each blocks.
- No effect on `Stop`, `SubagentStop`, `TaskCompleted`, `TeammateIdle`, or async hooks.
- Timeout: default 600 seconds for `command`, `http`, `mcp_tool`; 30 for `prompt`; 60 for `agent`. The `timeout` field is in seconds ("Timeout in seconds"). SessionEnd default 1.5 s.
- Changed since: README listed `onFailure` as a question to verify; it exists.
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/hooks-guide

## 5. What a hook "ask" does, by mode

- default: not found for hook "ask" specifically. General text: `"ask"` "prompts the user to confirm."
- acceptEdits: not found.
- plan: not found.
- auto:
  > "a PreToolUse hook's `"ask"` normally sends the tool call to the permission prompt, and the classifier doesn't decide it."
  Also: auto mode "still shows you those prompts" for hook-forced prompts. Exceptions: calls that also hit protected paths (precedence §5).
- dontAsk: no sentence on hook "ask". The page says "anything that would prompt is denied, though a mod you installed can still approve some of those calls." Ask rules are denied (precedence §5).
- bypassPermissions: hook "ask" not found. Explicit ask rules still prompt (precedence §5).
- `claude -p`:
  > "Calls needing approval are denied unless you approve them with an allow rule, hook, `canUseTool` callback, or `--permission-prompt-tool`."
  Hook "ask" in `-p` is not named separately. When a call is denied with no one to answer, "Claude reads the reason in the tool result instead." `--permission-prompt-tool` is an approval route in that sentence. Auto mode with no prompt tool: blocks repeat to a threshold, then the action does not run and "Claude Code doesn't stop the run." With `--dangerously-skip-permissions` in `-p`: "the few calls that would still prompt are denied instead."
- Rules still apply: "Deny and ask rules are still evaluated regardless of what the hook returns."
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/permission-modes

## 6. Matcher syntax

- Rule:
  > Letters, digits, `_`, `-`, spaces, `,` and `|` are an exact name or a list of exact names; anything else is "a JavaScript regular expression, unanchored."
  So `Edit|Write|NotebookEdit` is a list of exact names.
- Case:
  > "Check that the matcher pattern matches the tool name exactly. Matchers are case-sensitive"
- Matching on `Bash|PowerShell` is the page's example for covering both shell tools.
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/hooks-guide

## 7. Exec form on Windows

- Same as precedence §10 for `args` and "no shell".
- Lookup:
  > "Claude Code resolves `command` as an executable on `PATH` and spawns it directly"
- Windows:
  > "On Windows, exec form requires `command` to resolve to a real executable such as a `.exe`."
  `.cmd` and `.bat` shims are not executables and "can't be spawned without a shell". `PATHEXT`: not mentioned. Changed since precedence §10: that file did not record the `.exe` requirement.
- Args: "each `args` element is one argument exactly as written."
- Spaces: "Absolute paths with spaces, such as `C:\Program Files\nodejs\node.exe`, are a single valid executable."
- `${CLAUDE_PROJECT_DIR}`: described as "the project root where the session started"; the onFailure example uses `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check-command.js"]` with `"command": "node"`. For PowerShell-shell hooks: "Don't write the bare `$CLAUDE_PROJECT_DIR` spelling".
- URL: https://code.claude.com/docs/en/hooks

## 8. Paths Claude Code protects on its own

- Page definition: protected paths are "a small set of paths [that hold] repository state and Claude's own configuration." Handling by mode:
  - default, acceptEdits: prompted.
  - plan: allowed in some interactive sessions with bypass available; otherwise routed to the classifier if auto is available, else prompted.
  - auto: "Routed to the classifier, which decides".
  - dontAsk: denied.
  - bypassPermissions: allowed.
- Directories: `.git`, `.config/git`, `.vscode`, `.idea`, `.husky`, `.cargo`, `.devcontainer`, `.yarn`, `.mvn`, `.claude` (exceptions: `.claude/worktrees/` and the session's plan files).
- Files: `.gitconfig`, `.gitmodules`, shell rc and profile files, `.npmrc`, `.yarnrc.yml`, `bunfig.toml`, `.pre-commit-config.yaml`, `.devcontainer.json`, `.mcp.json`, `.claude.json`.
- `permissions.allow` rules "do not pre-approve protected-path writes."
- Not covered by that list: `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` (not named as protected).
- A hook "allow" cannot approve critical-path removals or network-path reads: "No `PreToolUse` hook that returns `"allow"` approves one either."
- URL: https://code.claude.com/docs/en/permission-modes

## 9. Hooks in subagents, background and team sessions

- Subagents:
  > "When a subagent calls a tool, tool events such as `PreToolUse` and `PostToolUse` fire the same configured hooks as in the main conversation."
  Also: hooks from settings files, managed policy and plugins run inside subagents.
- Background sessions: the page names `agent_needs_input` and `agent_completed` events and says "Claude Code isolates a background session in its own worktree". Whether PreToolUse fires inside a background session: not found.
- Agent teams: `TaskCreated` input has `agent_id` for "the subagent or in-process teammate". Whether PreToolUse fires for teammates' tool calls: not found.
- Cloud sessions: shared `.claude/settings.json` is read in a one-repository session; in cloud threads in a project "none of a repository's `.claude/settings.json` permission rules, hooks, or `env` apply" (settings page).
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/settings

## 10. Files Claude Code loads as instructions or configuration

`~` is `%USERPROFILE%` on Windows; `CLAUDE_CONFIG_DIR` relocates every `~/.claude` path and `.claude.json`.
- Instructions:
  - `CLAUDE.md`: managed `C:\Program Files\ClaudeCode\CLAUDE.md` (macOS `/Library/Application Support/ClaudeCode/CLAUDE.md`, Linux and WSL `/etc/claude-code/CLAUDE.md`); user `~/.claude/CLAUDE.md`; project `./CLAUDE.md` or `./.claude/CLAUDE.md`. Loaded from the working directory and every directory above it at launch; subdirectory files load on demand.
  - `CLAUDE.local.md`: `./CLAUDE.local.md`, "loaded alongside CLAUDE.md".
  - `AGENTS.md`: "Project root, `.claude/`, or any directory"; read when no `CLAUDE.md` or `CLAUDE.local.md` is in the working directory or above (v2.1.277+); a setting can change this.
  - `@path/to/import` files inside CLAUDE.md: "Imported files are expanded and loaded into context".
  - `.claude/rules/*.md` (recursive) and `~/.claude/rules/`; rules with `paths:` load when a matching file is touched. Symlinks allowed.
  - Managed `claudeMd` key inside `managed-settings.json`.
  - Auto memory: `~/.claude/projects/<project>/memory/MEMORY.md` (first 200 lines or 25KB) plus topic files on demand.
  - `.claude/agent-memory/<name>/MEMORY.md` and `~/.claude/agent-memory/`.
  - `.claude/output-styles/*.md`, `~/.claude/output-styles/`: "a set of instructions that adjusts how Claude works".
- Skills, commands, agents:
  - `.claude/skills/<name>/SKILL.md`, `~/.claude/skills/`; `.claude/commands/*.md`, `~/.claude/commands/`; `.claude/agents/*.md`, `~/.claude/agents/`; `.claude/workflows/*.js`, `~/.claude/workflows/`.
  - Plugins: `~/.claude/plugins` (installed), synced ones in `~/.claude/plugins/synced/`.
- Configuration:
  - Settings: `~/.claude/settings.json`, `.claude/settings.json`, `.claude/settings.local.json`, managed `managed-settings.json` ("System-level, varies by OS"; Windows path not read) and server-managed; `--settings` file.
  - `.mcp.json` (project root); personal MCP servers and trust in `~/.claude.json`.
  - `~/.claude/keybindings.json`, `~/.claude/themes/*.json`, `.worktreeinclude`.
- `.claude/hooks/`: not listed on the claude-directory page as a loaded location. Hooks are registered in settings (or skill, agent, plugin frontmatter); a script's folder is the user's choice (the docs' examples use `.claude/hooks/...`).
- Edits to settings files reload in the running session; output styles are read at startup.
- URLs: https://code.claude.com/docs/en/claude-directory ; https://code.claude.com/docs/en/memory ; https://code.claude.com/docs/en/settings

## Not found

- `MultiEdit` as a current tool (absent from the tools reference and SDK input types).
- Whether `notebook_path` is always absolute, and drive-letter case on Windows.
- Hook "ask" behavior stated for default, acceptEdits, plan, bypassPermissions, and in `claude -p`.
- Whether a user also sees a hook "deny" reason.
- `deny` JSON with an exit code other than 0 or 2 (the two statements conflict).
- `PATHEXT` handling for exec form.
- PreToolUse firing in background sessions and for agent-team teammates.
- Windows path of `managed-settings.json` (page not read).
