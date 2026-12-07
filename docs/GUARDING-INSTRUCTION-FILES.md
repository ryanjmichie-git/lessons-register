# Guarding instruction files

## The problem

Coding agents read instruction files at the start of every session: CLAUDE.md,
AGENTS.md, skills, rules and settings. They can also edit them. One bad edit changes
every later session, often with no one noticing. In a folder without git, there is no
diff to review and no history to restore. A rule inside the file, such as "never edit
this file", does not stop the edit. The agent can ignore it, and the edit can delete it.

## Three layers, plus recovery

Each guard lives outside the file it protects.

1. **In the session.** A hook runs before each file edit. It asks a person before an
   instruction file changes: in one repository, or in every folder with the
   user-profile install.
2. **Before the turn ends.** A hook runs the verify command, the lesson check included.
3. **Before merge.** CODEOWNERS sees every pull request. CI sees each one that starts a
   workflow; the table shows which agents' pull requests may not.

**Recovery** sits under all three: git, or a local file-history tool. The kit does not
do recovery.

## Which layer covers which tool

| Tool | Layers 1 and 2 (hooks) | Layer 3 (CI, CODEOWNERS) |
| --- | --- | --- |
| Claude Code, local | Yes | Yes, on its pull request |
| Claude Code in the cloud | One repository: the repo's hooks load, but the docs do not name the two events the kit uses. A project, or several repositories: no | Yes, on its pull request |
| Cursor, local | No: Cursor does not enforce a hook's "ask" | Yes, on its pull request |
| Cursor background agents | No | Yes, on its pull request |
| Codex, local or cloud | No: Codex lets the edit go ahead after a hook's "ask" | Yes, when its diff becomes a pull request |
| GitHub agents (Copilot coding agent, Claude Code GitHub Action) | Not documented | Copilot: yes. The Action: only if it does not push with the default `GITHUB_TOKEN` |

Sources: [cloud agents](research/cloud-agents.md),
[Cursor and Codex hooks](research/cursor-codex-hooks.md),
[ADR 0006](decisions/0006-guard-tools-wired.md).

## Hook, permission rule or instruction?

- **Use an instruction** (CLAUDE.md, AGENTS.md, a skill) to tell the agent how to work:
  conventions, lessons, the reason behind a rule. It guides. It stops nothing.
- **Use a permission rule** (`ask` or `deny` in the settings) for a fixed path that must
  always prompt. No mode approves an explicit `ask` rule on its own: it prompts even in
  bypassPermissions, and dontAsk denies it
  ([precedence](research/claude-code-precedence.md), section 5). A rule cannot see the
  branch or a folder outside the project.
- **Use a hook** for a decision that needs context: the branch, whether the folder is a
  repository, a path outside the project. It runs code before the edit. What a hook's
  "ask" does is documented mode by mode only for auto mode
  ([hooks](research/claude-code-hooks.md), section 5).
- **Use CI** for anything that must hold whoever made the change, cloud agents
  included.

The kit uses all four. The lessons register is an instruction file. Ask rules cover
the fixed names, and the hook covers the rest
([ADR 0005](decisions/0005-guard-permission-rules.md)). CI checks each pull request that
starts a workflow.

## Honest gaps

- The hook sees the file-edit tools, not shell commands.
- A person who answers yes lets the edit through.
- An agent that skips the hooks meets only CI, and only when its change reaches a pull
  request.
- Nobody has measured whether lessons help: the register has no run data yet.

The full list: [LIMITATIONS.md](LIMITATIONS.md).
