# Cursor and Codex: edit-time hooks, config, instruction files

Read on 2026-12-02. Sources: Codex docs (developers.openai.com/codex, which redirects to
learn.chatgpt.com/docs); Cursor: see caveat. Pages were read through a page-fetch tool
that returns processed text, so each quote is the wording as returned, not checked
against the raw page. Facts only.
Changed since: no earlier `docs/research/` file covered Cursor or Codex.
`docs/research/README.md` lists this topic as planned, with no claims to compare.

Caveat on Cursor sources: every cursor.com/docs URL tried (agent/hooks, hooks, hooks.md,
agent/third-party-hooks, context/rules, help/customization/rules.md) answered with a
308 redirect to docs.grok.com/build/agents-window/... That host's pages say they are for
"Grok Build", while using Cursor-named paths (`.cursor/hooks.json`, `.cursor/rules/`).
No page on a Cursor-owned host was read in full. Cursor answers below therefore come
from (a) the docs.grok.com pages, labelled GROK-HOST, which may describe Grok Build and
not Cursor, (b) a Cursor staff forum thread, (c) a third-party blog on Cursor 1.7 beta,
(d) search-result summaries of cursor.com pages that were not opened. Treat every Cursor
answer as unconfirmed against Cursor's own docs.
Codex redirects: developers.openai.com/codex/hooks, /agent-approvals-security.md and
/codex/hooks.md redirect to learn.chatgpt.com/docs/... (same product, Codex).

## 1. Cursor hook events and a pre-edit event

- GROK-HOST event list: sessionStart, sessionEnd, preToolUse, postToolUse, postToolUseFailure,
  subagentStart, subagentStop, beforeShellExecution, afterShellExecution, beforeMCPExecution,
  afterMCPExecution, beforeReadFile, afterFileEdit, beforeSubmitPrompt, preCompact, stop,
  afterAgentResponse, afterAgentThought. Tab: beforeTabFileRead, afterTabFileEdit. Also workspaceOpen.
- No event named for "before file edit". The closest are `preToolUse` (fires before any tool,
  including Write, per the GROK-HOST page) and `beforeReadFile` (a read, not an edit).
- `preToolUse` stdin (GROK-HOST): `tool_name`, `tool_input`, `tool_use_id`, `cwd`, `agent_message`.
  The page does not say where the file path sits inside `tool_input`. Output: `permission`
  `"allow"` or `"deny"`; `"ask"` "is accepted but not enforced for this hook"; optional
  `user_message`, `agent_message`, `updated_input`.
- `beforeReadFile` stdin (GROK-HOST): `file_path`, `content`, `attachments`. Output: `permission`
  (`allow` or `deny`), optional `user_message`. A third-party post on Cursor 1.7 beta lists
  `file_path` plus `conversation_id`, `generation_id`, `workspace_roots`, and permission
  values `allow`, `deny`, `ask`.
- `afterFileEdit`: third-party post lists `file_path`, `edits` (`old_string`/`new_string` pairs).
  > "you cannot communicate to the user, agent or stop the agent"
  That post (gitbutler, secondary) says this of its output. It is after the edit.
- Exit codes (GROK-HOST): `0` success, use JSON; `2` blocks the action (same as deny); other
  codes: hook failed and the action proceeds (fail-open by default). Schema has `failClosed`, default `false`.
- Path form: absolute or relative not stated in the pages read.
- URLs: https://docs.grok.com/build/agents-window/hooks ; https://blog.gitbutler.com/cursor-hooks-deep-dive

## 2. Cursor hook config, Windows, cloud

- Locations (GROK-HOST): project `<project-root>/.cursor/hooks.json`; user `~/.cursor/hooks.json`;
  enterprise `C:\ProgramData\Cursor\hooks.json` (Windows), `/Library/Application Support/Cursor/hooks.json`
  (macOS), `/etc/cursor/hooks.json` (Linux/WSL); team: web dashboard. Priority: Enterprise, Team, Project, User.
  The third-party post says hooks from all locations run.
- Schema (GROK-HOST): top-level `"version": 1` (required) and `hooks` mapping event name to an array.
  Per entry: `command` (required), `type` (`"command"` default or `"prompt"`), `timeout`,
  `loop_limit`, `failClosed`, `matcher` (regex). No `args` field is listed.
- Windows shell (GROK-HOST):
  > "the desktop app runs hook commands through PowerShell and pipes the JSON into the command."
  Scripts read input from `$input`. This sentence names the desktop app; the CLI is not addressed.
- Cloud agents (GROK-HOST): only command hooks run; project hooks run; team and enterprise hooks run
  on Enterprise plans; user hooks (`~/.cursor/hooks.json`) do not. Not supported there: sessionStart,
  sessionEnd, tab hooks, workspaceOpen, and MCP hooks except on Self-Hosted Machines.
- Cursor staff forum reply, 2026-06-01 (dated post, not docs):
  > "any files that only exist locally (not tracked by git) won't be present in the cloud VM."
  The same thread: staff said `afterFileEdit` is supported in cloud agents; hooks fail open.
- Beta labels: none in the GROK-HOST content. The third-party post calls hooks a Cursor 1.7 beta (2025).
- URLs: https://docs.grok.com/build/agents-window/hooks ; https://forum.cursor.com/t/project-level-afterfileedit-hooks-not-firing-in-cloud-agents/161847

## 3. Cursor rules and instruction files

- GROK-HOST rules page, Agents Window: `.mdc` files in `.cursor/rules/` incl. subfolders, with
  frontmatter (`alwaysApply`, `globs`, `description`). Plain `.md` there are ignored.
- GROK-HOST, terminal UI: `*.md` in `.grok/rules/`, `.cursor/rules/`, `.claude/rules/`; no `.mdc`.
- `AGENTS.md`: read in project root and subdirectories (GROK-HOST).
  > "Grok Build supports AGENTS.md in the project root and subdirectories."
- User rules (Customize, Rules) and team rules (dashboard, outrank project and user): GROK-HOST.
- `.cursorrules` and `CLAUDE.md`: not on the GROK-HOST page.
- Search-result summary of cursor.com pages (not opened, secondary): `.cursorrules` is legacy and
  deprecated but still supported; `AGENTS.md` and `CLAUDE.md` are read from the project root;
  the help page describes `AGENTS.md` as a single file with no scoping (conflicts with the GROK-HOST
  nested claim). Nested `AGENTS.md` claim for Cursor comes only from a third-party guide.
- URLs: https://docs.grok.com/build/agents-window/rules ; https://cursor.com/help/customization/rules (not opened)

## 4. Codex: a command before a file edit

- Yes, hooks exist. Events: SessionStart, SessionEnd, SubagentStart, PreToolUse, PermissionRequest,
  PostToolUse, PreModelRequest, PostModelRequest, PreCompact, PostCompact, UserPromptSubmit,
  SubagentStop, Stop, Interrupt.
- `PreToolUse` matcher for the edit tool: regex on tool name; for `apply_patch` the matcher can also
  be `Edit` or `Write`, but input still reports `tool_name: "apply_patch"`.
- PreToolUse stdin: `tool_name`, `tool_use_id`, `tool_input`, `turn_id`; common `session_id`, `cwd`,
  `hook_event_name`, `model`, `transcript_path`, `permission_mode`. The patch is a string in
  `tool_input.command`; no separate file-path field is listed.
  > "`Bash` and `apply_patch` use `tool_input.command`."
  (Added by the main session on 2026-12-02 from the raw page, https://developers.openai.com/codex/hooks.md.)
- Output: `hookSpecificOutput.permissionDecision` `"deny"` blocks; legacy `decision: "block"` with `reason`
  accepted; `"allow"` with `updatedInput`; `additionalContext` does not block.
  > "Unsupported: "ask""
  (as returned: `"ask"`, legacy `"approve"`, `continue: false`, `stopReason`, `suppressOutput` mark the hook run failed and the tool call continues.)
- Exit codes: `0` with no output continues; `2` blocks, reason on stderr; for PreToolUse plain stdout is ignored.
- Config (see 4a): `hooks.json` or inline `[hooks]` in `config.toml`.
- Label: no beta or experimental label on the page. `hooks` is on by default; `codex_hooks` is a deprecated alias.
  A search-result summary said an older page called it experimental.
- Trust: non-managed hooks must be reviewed; trust is tied to the hook hash; `/hooks` reviews;
  `--dangerously-bypass-hook-trust` skips the check for one run.
- Failure: a PreToolUse error, timeout or malformed response can let the tool run.
- URL: https://learn.chatgpt.com/docs/hooks.md (from https://developers.openai.com/codex/hooks)

### 4a. Codex hook config locations and Windows
- System `/etc/codex/hooks.json` or `%ProgramData%\OpenAI\Codex\hooks.json`; user `$CODEX_HOME/hooks.json`;
  trusted project `.codex/hooks.json`; inline `[hooks]` in `config.toml`; managed in `requirements.toml`;
  plugin `hooks/hooks.json`. Declaring both formats in one layer gives a startup warning.
- Windows: `commandWindows` (or `command_windows`) override; `windows_managed_dir` for managed scripts.
  The shell used to run hook commands on Windows was not stated in the page as read.
- Not found whether the IDE extension runs hooks (page says "Codex", CLI `/hooks` named only).

## 5. Codex approval and sandbox modes

- Sandbox modes: `read-only` (no file writes without asking), `workspace-write` (edits and commands in
  the workspace; edits outside need approval), `danger-full-access` ("No sandbox and no approvals").
- Approval policies: `on-request` (asks before editing outside the workspace or needing network),
  `never` (never asks; sandbox still applies), `granular` (selected prompts interactive, others rejected),
  `untrusted` (retired):
  > "Codex and ChatGPT Work no longer support `approval_policy = "untrusted"`."
- Defaults: version-controlled folders get `workspace-write` with `on-request`; others `read-only`.
- Protected in `workspace-write`, recursively: `.git`, and `.agents`, `.codex`, `.aws` when directories.
- URL: https://learn.chatgpt.com/docs/agent-approvals-security.md

## 6. Codex instruction files, skills, prompts

- Global: in `~/.codex` (or `CODEX_HOME`), `AGENTS.override.md` if present, else `AGENTS.md`.
  > "Codex uses only the first non-empty file at this level."
- Project: root (usually Git root) down to cwd; per directory, `AGENTS.override.md`, then `AGENTS.md`, then
  `project_doc_fallback_filenames`; at most one file per directory. No root found: only cwd.
- Merge: concatenated root-first; closer files take precedence. Override replaces same-directory `AGENTS.md`.
- Fallback filenames: `project_doc_fallback_filenames` in `~/.codex/config.toml`, e.g. `["TEAM_GUIDE.md", ".agents.md"]`.
- Size: `project_doc_max_bytes`, default 32 KiB; reading stops at the limit; empty files skipped.
- Skills (search summary of the skills page, not opened): repo `.agents/skills` from cwd up to repo root;
  user `$HOME/.agents/skills`. Custom prompts: deprecated; folder `~/.codex/prompts`, top-level `.md` only.
  Cloud page: "Skills stored in your repository are available in cloud tasks."
- URLs: https://learn.chatgpt.com/docs/agent-configuration/agents-md ; https://developers.openai.com/codex/custom-prompts

## 7. Cloud agents

- Cursor background/cloud agents: see section 2 (GROK-HOST: project command hooks run, user hooks do not).
- Codex cloud tasks: the hooks page says Work Cloud with local computer access supports only Global MCP hooks;
  command, prompt, agent handlers and local hooks are not supported in that mode. This is a "Work Cloud"
  mode, not stated to be the same as Codex cloud tasks.
- Cloud-environments page: does not say whether AGENTS.md, `.codex/hooks.json` or local `config.toml` apply.
- URLs: https://learn.chatgpt.com/docs/hooks.md ; https://learn.chatgpt.com/docs/environments/cloud-environments.md

## Not found

- Any page on a Cursor-owned host that was readable (all redirected to docs.grok.com).
- A Cursor event that fires before a file edit by name; the file-path key inside Cursor `preToolUse` `tool_input`.
- Whether Cursor loads `.cursorrules` or `CLAUDE.md`, from a page actually read.
- A file-path field in Codex `PreToolUse` input for `apply_patch` (only the patch text, in `tool_input.command`).
- The shell Codex uses to run hook commands on Windows; IDE-extension hook support.
- Whether Codex cloud tasks run repo hooks or read AGENTS.md.
