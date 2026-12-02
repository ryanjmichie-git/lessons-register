# 0007 — One register, loaded by import in Claude Code and by one AGENTS.md block in Cursor and Codex

Date: 2026-12-02. Status: accepted.

## Context

Spec 05: one register every agent reads, in Claude Code, Cursor and Codex (R5.1);
an import or a reference over a copy, and a copy only where a tool needs one, kept in
step by `sync-lessons.mjs` and checked by the lesson check (R5.2); the propose-lesson
skill, and a way for Cursor to run it (R5.3, R5.4). Since 30 Nov 2026 Cursor's desktop
app is called Grok Build, and its docs live on docs.grok.com/build; the maintainer
decided those docs count as Cursor's (`docs/research/cursor-grok-build.md`). Facts
below come from `docs/research/tool-loading.md` (read 2026-12-02); GROK-HOST marks
a fact from docs.grok.com.

| Tool | Loads as instructions | Can it pull in another file? | Skills from |
| --- | --- | --- | --- |
| Claude Code | `CLAUDE.md` (AGENTS.md only when there is no CLAUDE.md, v2.1.277+) | Yes: `@path`, relative to the importing file, up to four hops (Q1, Q2) | `.claude/skills/` (Q3) |
| Cursor (GROK-HOST) | `AGENTS.md` in the root and subfolders; `.cursor/rules/*.mdc` (Q5) | No: an `@file` in a rule is "not inlined into the prompt" (Q6) | `.agents/skills/`, `.cursor/skills/`, and "for compatibility" `.claude/skills/`, `.codex/skills/` (Q7) |
| Codex | `AGENTS.md` (or `AGENTS.override.md` in its place) from the root down to the working folder, up to 32 KiB (Q8) | Not found in the docs (Q8) | `.agents/skills/` only (Q9) |

## Decision

- **Claude Code** loads the register through an import in the root CLAUDE.md:
  `@lessons/team-lessons.md` (`kit/templates/lessons/claude-md-import.md`). No copy.
- **Cursor and Codex** load it from one copy: the register's text, verbatim, in a block
  of the root AGENTS.md between `<!-- team-lessons:start ... -->` and
  `<!-- team-lessons:end -->`. `kit/bin/sync-lessons.mjs` writes the block and any
  configured `copies`. Codex reads `AGENTS.override.md` in place of AGENTS.md in the
  same folder (Q8), so a root `AGENTS.override.md` carries the block too. When the
  register exists, the lesson check fails when a root AGENTS.md or AGENTS.override.md
  has no block, a block that differs from the register, or broken markers; when a
  register line holds the marker text while one of those files needs the block; and
  when a copy differs.
- **The skill** ships to `.claude/skills/propose-lesson/SKILL.md`, which Claude Code
  loads and Cursor loads for compatibility: that folder is R5.4's Cursor way. Its
  frontmatter is `name` and `description` only, the keys every tool documents.
- **Codex gets no skill** from the kit; `docs/LIMITATIONS.md` says how to add it.

## Why

- Neither Cursor nor Codex documents an include, so text that must be in their context
  has to be in AGENTS.md itself. Both read the root AGENTS.md, so one block serves both,
  and one file to check is simpler than a copy per tool.
- A Cursor rule with `@lessons/team-lessons.md` would only point at the file; the agent
  reads it "when it needs the content". A reference does not load the register.
- Verbatim text needs no parser, and the register's header, which says how lessons
  change, comes along. Line endings do not count, as everywhere in the lesson check.
- A missing block fails the check, in AGENTS.md and in an AGENTS.override.md that Codex
  would read instead, so neither deleting the block nor adding an override in the top
  folder cuts Cursor or Codex off without a red check. The ways the check does not
  cover, such as deleting the whole AGENTS.md, are listed in `docs/LIMITATIONS.md`,
  "Loading the lessons". A repo with no AGENTS.md is left alone, and sync never
  creates one: whether a repo uses AGENTS.md is the team's choice.
- AGENTS.md does not join the branch rule: people edit the rest of it on any branch.
  The block can only match the register, and the register changes only on `lesson/*`.
- `allowed-tools` is "Experimental" in the Agent Skills standard (Q4) and Cursor's
  skills page does not list it; pre-approving git commands would also undercut "ask
  before push".
- We give up: nested AGENTS.md files (both tools read them) carry no block; Codex users
  copy the skill by hand; an adopter who already has an AGENTS.md sees verify fail until
  they run sync once.

## Alternatives considered

- A whole-file copy per tool (`.cursor/rules/team-lessons.mdc`, a Codex fallback
  filename): two copies where one block serves both; the `.mdc` copy would also need
  frontmatter the register does not have, and the Codex fallback name is user config.
- A reference line in AGENTS.md ("read lessons/team-lessons.md first"): no copy, but no
  tool promises to read it.
- AGENTS.md as a configured copy: the branch rule and the guard's deny would then block
  every other edit to AGENTS.md off a `lesson/*` branch.
- CLAUDE.md importing AGENTS.md instead of the register: works (Q1 documents
  `@AGENTS.md`), but ties Claude Code to a file a repo may not have. `kit/README.md` notes
  that a CLAUDE.md which already imports AGENTS.md needs no second import.
- The skill in `.agents/skills/` as well: Cursor reads both folders and would list the
  skill twice.
- A Cursor command: not documented for the desktop app (Q7).

## How we know

- `kit/test/check-lessons.test.mjs` ("R5.2: ..." tests) and `kit/test/sync-lessons.test.mjs`:
  the block, the copies, the markers, line endings, the outside-the-repo refusal.
- `kit/test/templates.test.mjs`: the section template is what sync writes; the import
  line sits outside a code block (Claude Code skips imports there, Q1).
- `kit/test/propose-lesson-skill.test.mjs`: AC-05.3 and AC-05.4.
- `docs/research/tool-loading.md`; the main session re-fetched the Q6 and Q7 sentences on
  2026-12-02. Re-check when Cursor's or Codex's docs on rules, AGENTS.md or skills change;
  if Cursor stops loading `.claude/skills/`, R5.4 needs another way.
