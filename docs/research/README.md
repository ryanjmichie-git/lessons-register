# Research notes

The `docs-researcher` subagent writes one file per topic here, from official docs,
with the date read, a short quote and a URL for every answer, and "Not found" where
the docs are silent. The kit and its docs cite these files instead of memory.

Planned topics (from the specs):

| File | Questions | Needed by |
| --- | --- | --- |
| `claude-code-hooks.md` | PreToolUse input fields for Edit/Write/NotebookEdit; decision values and precedence; what "ask" does in each permission mode and in `claude -p`; Stop input and blocking; `onFailure`; exec form and the Windows shell; when edited hooks take effect | spec 02, 03 |
| `cursor-codex-hooks.md` | Does Cursor or Codex have an event before a file edit? Its input and output? User-level config? | spec 02, 04 |
| `tool-loading.md` | Which instruction files Claude Code, Cursor and Codex load, and how imports work | spec 05 |
| `cloud-agents.md` | Do Claude Code on the web, Cursor background agents and Codex cloud run project hooks? | spec 06 |

Written:

| File | Questions | Needed by |
| --- | --- | --- |
| `claude-code-precedence.md` | Which skill, command, subagent and plugin setting wins across levels; how permission rules merge across levels and across the Bash and PowerShell tools; what "ask" does in each mode; edit-rule paths; exec-form hooks; where auto memory lives | this repo's `.claude/settings.json` (kickoff step 0), spec 02, 04 |
| `github-actions-refs.md` | When `GITHUB_HEAD_REF` and `GITHUB_BASE_REF` are set and their form; what `actions/checkout` checks out on a pull request and on a push; what `fetch-depth: 0` fetches; current action versions | spec 01 (R1.5), spec 06 |

Already confirmed while the scaffold was built (2026-12-01), to be re-checked:
`tool_input.file_path` is absolute for Read, Edit and Write; `permissionDecision` is
`allow`, `deny`, `ask` or `defer`, with precedence deny > defer > ask > allow;
"allow" skips the permission prompt; Stop hooks block with `{"decision":"block","reason":…}`
and Claude Code caps stop-hook continuations at 8 in a row; hook `shell` defaults
to bash, or PowerShell on Windows without Git Bash; Claude Code reads AGENTS.md only
when there is no CLAUDE.md, unless CLAUDE.md imports it.
