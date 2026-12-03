# 04 — User-level install (`kit/bin/install-guard.mjs`)

Many instruction files live outside repos: the user's own `~/.claude/CLAUDE.md`,
personal skills, and workspace folders with no git. A repo-level hook cannot see
those. The user-level install registers the guard in the user's Claude Code
settings, so it protects instruction files in every folder.

## Requirements

- **R4.1** Default is a dry run: print what would change, write nothing.
- **R4.2** `--apply`: copy the guard to a stable folder under the user's Claude
  config (confirm the right place in the docs), back up `settings.json` with a
  timestamp, merge one PreToolUse entry into existing hooks without changing others,
  and print what it did.
- **R4.3** Running `--apply` twice changes nothing the second time.
- **R4.4** `--remove`: take out only the kit's entry and the copied script; keep the
  backup.
- **R4.5** Malformed `settings.json`: refuse with a clear message; write nothing.
- **R4.6** `--home <dir>` points the script at another home folder. Tests always use
  it with a temp folder. Nothing in the test suite may touch the real home folder.
- **R4.7** Cursor: the installer does not wire Cursor. Cursor documents user hooks
  (`~/.cursor/hooks.json`), but its `preToolUse` does not enforce "ask" and documents
  no file path (ADR 0006). The installer's output says so.

## Acceptance criteria

- **AC-04.1** `kit/test/install-guard.test.mjs` covers dry run, apply, merge with
  existing hooks, apply twice, remove, malformed settings, and a home path with spaces.
- **AC-04.2** The README's user-profile setup is three commands or fewer, Windows first.
- **AC-04.3** A manual check (in the README) that a person runs once on a real
  machine: after install, ask Claude Code in a folder without git to edit CLAUDE.md
  and see the prompt. The session that builds this does not run it.
