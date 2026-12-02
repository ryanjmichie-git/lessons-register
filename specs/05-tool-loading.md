# 05 — Loading the lessons in each tool, and the propose-lesson skill

The register is useful only if every agent reads it. In cursor-agent-swarm it
reached Grok only. This spec makes one register load in Claude Code, Cursor and
Codex, and ports the propose-lesson skill.

## What the docs said when this spec was written (re-check; cite in the ADR)

- Claude Code reads CLAUDE.md files; `@path` imports load other files (up to four
  hops). It reads AGENTS.md when there is no CLAUDE.md (v2.1.277 or later); with
  both, it reads only CLAUDE.md unless CLAUDE.md imports AGENTS.md. Target under
  200 lines per CLAUDE.md. Source: code.claude.com/docs/en/memory.
- Project skills live in `.claude/skills/<name>/SKILL.md`; `description` decides
  when the skill loads. Source: code.claude.com/docs/en/skills.

## Requirements

- **R5.1** The `docs-researcher` confirms, from current docs, how Claude Code,
  Cursor and Codex load project instructions, and writes `docs/research/tool-loading.md`.
- **R5.2** One source of truth. Prefer an import or reference over a copy. If a tool
  needs a copy, `kit/bin/sync-lessons.mjs` generates it, and the lesson check fails
  when a copy differs from what sync would write.
- **R5.3** Port the propose-lesson skill to `kit/templates/claude/skills/propose-lesson/SKILL.md`:
  draft one line with a source a teammate can open; stop on a duplicate, a conflict
  or a full register; require a clean working tree; branch `lesson/<slug>` from the
  base branch; add the line; run verify; commit; **ask before push or pull request**;
  switch back. In a folder without git: show the line and let the guard's prompt be
  the approval.
- **R5.4** Give Cursor a way to run the same steps (a rule, a command or a skill
  folder, whichever Cursor documents).
- **R5.5** Templates for the CLAUDE.md import line and the AGENTS.md section live in
  `kit/templates/`.

## Acceptance criteria

- **AC-05.1** An ADR cites the docs for each tool and says what the kit uses.
- **AC-05.2** If copies exist: sync tests, and a drift test where an edited copy
  fails the lesson check.
- **AC-05.3** The skill's frontmatter keeps to the portable keys (`name`,
  `description`, `allowed-tools`, …) and its name is `[a-z0-9-]`, at most 64 characters.
- **AC-05.4** The skill's description names when to use it ("make that a team
  lesson", a reviewer's proposed lessons) and when not (a personal preference
  belongs in the user's own memory).
- **AC-05.5** A manual check in the README: in a fresh session, "make that a team
  lesson" runs the skill and stops before push.
