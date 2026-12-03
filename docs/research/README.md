# Research notes

The `docs-researcher` subagent writes one file per topic here, from official docs,
with the date read, a short quote and a URL for every answer, and "Not found" where
the docs are silent. The kit and its docs cite these files instead of memory.

Planned topics (from the specs):

| File | Questions | Needed by |
| --- | --- | --- |
| `claude-code-hooks.md`, a second part | When edited hooks take effect | spec 03 (AC-03.3) |

Written:

| File | Questions | Needed by |
| --- | --- | --- |
| `tool-loading.md` | How Claude Code, Cursor (the Grok Build desktop app) and Codex load instruction files and skills; CLAUDE.md imports; includes in Cursor rules and Codex AGENTS.md; the Agent Skills frontmatter | spec 05 |
| `cursor-grok-build.md` | What happened to Cursor's docs: SpaceX bought Cursor (Aug 2026) and renamed its desktop app Grok Build (30 Nov 2026) | spec 00, 05 |
| `claude-code-stop-hook.md` | Stop input (`stop_hook_active`) and output (`decision`, `reason`, `systemMessage`); the cap of 8 continuations; when Stop fires; timeouts and `onFailure` on Stop; the same hook at two levels; `CLAUDE_PROJECT_DIR` and the hook's folder; Node's `shell` and `timeout` on Windows | spec 03 |
| `claude-code-precedence.md` | Which skill, command, subagent and plugin setting wins across levels; how permission rules merge across levels and across the Bash and PowerShell tools; what "ask" does in each mode; edit-rule paths; exec-form hooks; where auto memory lives | this repo's `.claude/settings.json` (kickoff step 0), spec 02, 04 |
| `github-actions-refs.md` | When `GITHUB_HEAD_REF` and `GITHUB_BASE_REF` are set and their form; what `actions/checkout` checks out on a pull request and on a push; what `fetch-depth: 0` fetches; current action versions | spec 01 (R1.5), spec 06 |
| `claude-code-hooks.md` | PreToolUse input fields for Edit, Write and NotebookEdit; output shape and exit codes; `onFailure` and timeouts; what a hook "ask" does in each mode and in `claude -p`; matcher syntax; exec form on Windows; Claude Code's own protected paths; hooks in subagents; every file Claude Code loads | spec 02 |
| `claude-code-user-install.md` | Whether `~/.claude` has a documented hooks folder; which variables are substituted in hook `args`; hook working directory; unknown settings fields, invalid JSON, schema, BOM, whether Claude Code rewrites `~/.claude/settings.json`; what disables a user hook; when a user-settings hook takes effect; `Edit(//**/...)` rules on Windows | spec 04 (R4.2, R4.5) |
| `cursor-codex-hooks.md` | Cursor and Codex hook events, and whether one fires before a file edit; their input, output and config locations; Codex approval and sandbox modes; the instruction files each loads; hooks in cloud agents | spec 02, 04, 05 |
| `cloud-agents.md` | Do Claude Code on the web, claude-code-action, Cursor cloud agents, Codex cloud and the Copilot coding agent run project hooks; how their work reaches the repo | spec 06 (R6.5) |
| `github-codeowners-protection.md` | CODEOWNERS syntax and location; branch protection and ruleset API calls; self-approval and admin bypass; checkout and setup-node versions; macos-latest; hidden and bidirectional Unicode | spec 06 (R6.1 to R6.4) |

Already confirmed while the scaffold was built (2026-12-01), to be re-checked:
`tool_input.file_path` is absolute for Read, Edit and Write; `permissionDecision` is
`allow`, `deny`, `ask` or `defer`, with precedence deny > defer > ask > allow;
"allow" skips the permission prompt; Stop hooks block with `{"decision":"block","reason":…}`
and Claude Code caps stop-hook continuations at 8 in a row; hook `shell` defaults
to bash, or PowerShell on Windows without Git Bash; Claude Code reads AGENTS.md only
when there is no CLAUDE.md, unless CLAUDE.md imports it.
