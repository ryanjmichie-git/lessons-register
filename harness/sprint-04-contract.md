# Sprint 04 contract — Loading the lessons in each tool, and the propose-lesson skill

Date: 2026-12-02. Spec: `specs/05-tool-loading.md`. Branch: `feature/04-tool-loading`.
Status: approved by the maintainer on 2026-12-02, as written, with the nine design
decisions below and the spec 00 and spec 05 edits (one commit).

## Scope

Make one lessons register reach every agent: Claude Code through a CLAUDE.md import, Cursor and Codex through one generated block in the root AGENTS.md, kept in step by `kit/bin/sync-lessons.mjs` and checked by the lesson check. Ship the propose-lesson skill as a template that Claude Code and Cursor both load. It goes now because the lesson check names the skill in every branch-rule message (R1.7) and the skill does not exist yet, and because in cursor-agent-swarm the register reached one tool only.

Decided before this contract (maintainer, 2026-12-02): the Grok Build desktop app is Cursor, renamed on 30 Nov 2026 (`docs/research/cursor-grok-build.md`), so docs.grok.com/build counts as Cursor's docs; the skill is installed in this repo too; the register template is added in this sprint.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R5.1 | A cited note on how each tool loads instructions and skills | `docs/research/tool-loading.md` |
| R5.2 / AC-05.2 | Sync writes the AGENTS.md block and each `copies` file; an edited block or copy, or a root AGENTS.md without the block, fails the lesson check | `kit/test/sync-lessons.test.mjs`; new tests in `kit/test/check-lessons.test.mjs` |
| R5.3 | The skill template carries every R5.3 step | `kit/templates/claude/skills/propose-lesson/SKILL.md`; evaluator read; AC-05.5 |
| R5.4 | Cursor runs the same skill from `.claude/skills/` (decision 6) | ADR 0007, with the GROK-HOST quote |
| R5.5 | The register, the CLAUDE.md import line and the AGENTS.md block as templates | `kit/test/templates.test.mjs`: the register passes the check; the block template equals sync's output for it; the import path is the default `lessonsPath` |
| AC-05.1 | An ADR cites the docs for each tool and says what the kit uses | `docs/decisions/0007-tool-loading.md` |
| AC-05.3 | Frontmatter keys `name` and `description` only; `name` is `[a-z0-9-]`, at most 64 characters, and equals its folder | `kit/test/propose-lesson-skill.test.mjs` |
| AC-05.4 | The description names when to use the skill and when not | the same test pins the phrases |
| AC-05.5 | A manual check in the README | README, "Manual checks"; a person runs it once |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-04-contract.md` | new | this contract |
| `docs/research/tool-loading.md`, `docs/research/cursor-grok-build.md`, `docs/research/README.md` | new, new, changed | R5.1; the Cursor decision's evidence |
| `specs/00-product.md`, `specs/05-tool-loading.md` | changed, own commit | Grok Build desktop is Cursor; R5.4 wording |
| `kit/bin/check-lessons.mjs` | changed | drift check; exports for sync; runs its CLI only as the entry script |
| `kit/bin/sync-lessons.mjs` | new | R5.2 |
| `kit/test/check-lessons.test.mjs`, `kit/test/sync-lessons.test.mjs`, `kit/test/templates.test.mjs`, `kit/test/propose-lesson-skill.test.mjs` | changed, new, new, new | tests |
| `kit/templates/lessons/team-lessons.md`, `claude-md-import.md`, `agents-md-section.md` | new | R5.5 |
| `kit/templates/claude/skills/propose-lesson/SKILL.md` | new | R5.3, R5.4 |
| `kit/README.md` | changed | lists `sync-lessons.mjs` and `templates/lessons/` |
| `docs/decisions/0007-tool-loading.md` | new | AC-05.1 |
| `docs/LIMITATIONS.md` | changed | root AGENTS.md only; no Codex skill; the guard's skill-folder gap; GROK-HOST caveat; Codex's 32 KiB |
| `README.md` | changed | AC-05.5's manual check |
| `.claude/skills/propose-lesson/SKILL.md`, `tests/dev-hooks.test.mjs` | new, changed | this repo runs the skill; a test keeps it equal to the template |
| `evals/proposed/2026-12-02-sprint-04.jsonl` and `.md` | new | guard cases for the skill-folder gap |

## Must pass at the end

- `npm run verify` green.
- `npm run evals`: lessons/dev 17/17 and guard/dev 45/45, critical 0 (both are in the gate).
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- Graduates into `evals/gate.json`: no (spec 00: sprint 4 has no suite).
- CI on the pull request: windows-latest and ubuntu-latest green.

## Research needed first

Done. `docs/research/tool-loading.md` (docs-researcher, 2026-12-02; returned in plan mode and saved as-is) and `docs/research/cursor-grok-build.md` (docs-researcher, 2026-12-02). The main session re-fetched the two Cursor sentences the design rests on (an `@file` in a rule is not inlined; skills load from `.claude/skills/` "for compatibility"); both match. What the research changes in the build:

- Claude Code: an `@path` import is relative to the importing file, up to four hops. AGENTS.md is not read when a CLAUDE.md exists, unless CLAUDE.md imports it. `.agents/skills/` is not documented.
- Cursor (GROK-HOST): reads AGENTS.md in the root and subfolders, and `.cursor/rules/*.mdc`. An `@file` in a rule is "not inlined into the prompt". Skills load from `.agents/skills/` and `.cursor/skills/`, and from `.claude/skills/` and `.codex/skills/` "for compatibility". `name` is lowercase letters, numbers and hyphens, and matches its folder. Commands are not documented for the desktop app.
- Codex: reads AGENTS.md from the root down to the working folder, up to 32 KiB, with no documented include. Skills load only from `.agents/skills/`.
- agentskills.io: `name` 1-64 characters, `[a-z0-9-]`, matches its folder; `description` 1-1024 characters; `allowed-tools` is "Experimental".

## Design decisions

1. **Claude Code loads the register by import, with no copy.** The template line is `@lessons/team-lessons.md` in the root CLAUDE.md. The snippet notes that from `.claude/CLAUDE.md` the line is `@../lessons/team-lessons.md`, and that a CLAUDE.md which already imports AGENTS.md needs no line (the block is in AGENTS.md).
2. **Cursor and Codex get one copy: a block in the root AGENTS.md.** Neither can include a file: Codex documents no include, and Cursor's `@file` is not inlined. The block is a start marker, the register's text verbatim, and an end marker:
   `<!-- team-lessons:start (generated from lessons/team-lessons.md by sync-lessons.mjs; edit that file) -->` … `<!-- team-lessons:end -->`.
   Verbatim needs no parsing, and the register's own header (how lessons change) comes along. Only the root AGENTS.md is handled; nested ones are a documented limit.
3. **The lesson check fails on drift (R5.2), when the register exists:**
   - the root AGENTS.md exists without the block, or the block differs from the register (line endings do not count), or the markers are broken (two start markers, a start without an end);
   - a `copies` file differs from the register (a copy is verbatim);
   - each message names the file and prints the sync command, with its path relative to the repo.
   A missing block fails, so deleting it cannot cut Cursor and Codex off without a red check. A repo with no AGENTS.md is untouched (this repo). AGENTS.md does not join the branch rule: people edit the rest of it. The block can only match the register, and the register changes only on `lesson/*`.
4. **`sync-lessons.mjs` is a thin CLI over `check-lessons.mjs`.** The check exports `loadConfig` and a pure function that gives each file's expected text, and runs its CLI only when it is the entry script (the guard's pattern, `kit/bin/guard-instructions.mjs:299`). Its output and behavior do not change. `node sync-lessons.mjs [root]` writes each `copies` file and the AGENTS.md block (it replaces the block, or appends one when AGENTS.md has none), keeps every other byte of AGENTS.md, does not create AGENTS.md (it says so), and prints what it changed. A second run changes nothing. Adopters keep both files in one folder.
5. **The skill uses `name` and `description` only.** `allowed-tools` is experimental, Cursor does not list it, and pre-approving git commands would weaken "ask before push". Name: `propose-lesson`. The description names the triggers ("make that a team lesson", a reviewer's or a report's proposed lessons) and the non-trigger (a personal preference belongs in the user's own memory), in under 1,024 characters. The body follows R5.3:
   1. Draft one line, `- <rule in the imperative>. Source: <URL, commit or path:line>.`
   2. Stop on a duplicate, a conflict, or a register that already holds 40 lessons.
   3. Require a clean working tree.
   4. Note the current branch; `git switch -c lesson/<slug> <baseBranch>`.
   5. Add the line.
   6. Run verify. If the lesson check says a copy is out of date, run the command it prints, then verify again.
   7. Commit.
   8. Ask before push or pull request.
   9. Switch back.
   In a folder without git: show the line, then edit; the guard's prompt is the approval.
6. **R5.4, Cursor: the same skill folder.** Cursor loads `.claude/skills/` "for compatibility" (GROK-HOST). Commands are not documented for the desktop app, and a rule would copy the steps. Spec 05 R5.4 now reads "(a rule, a command or a skill folder, whichever Cursor documents)".
7. **No Codex skill.** Spec 05 does not require one, and a copy in `.agents/skills/` would show the skill twice in Cursor. LIMITATIONS tells a Codex user to copy the folder there.
8. **Templates (R5.5) live in `kit/templates/lessons/`:** `team-lessons.md` (header and format rules, no lessons; passes the check), `claude-md-import.md` (the lines to paste), `agents-md-section.md` (exactly what sync writes for that register; a test keeps them equal). The snippets are not named CLAUDE.md or AGENTS.md, so no tool loads them from `kit/`.
9. **No change to eval cases.** Sprint 4 graduates no suite, and new lessons cases would change AC-01.1's count (a spec edit). Unit tests cover the drift check; new cases go to `evals/proposed/`.

## Out of scope

- The guard asking on `.agents/skills/`, `.cursor/skills/` and `.codex/skills/`, which Cursor and Codex load (a spec 02 edit; a later sprint or a small follow-up, the maintainer's call). LIMITATIONS records the gap; proposed eval cases go to `evals/proposed/`.
- The user-level install (spec 04, sprint 5). The CI template and CODEOWNERS (spec 06). The README rewrite (spec 07): this sprint adds only a "Manual checks" section.
- The Grok Build terminal app and grok.com chat (non-goal). Hill B, the skill's trigger rate (costs money; after this sprint, with approval).

## Risks and open questions

1. GROK-HOST facts rest on a fetch tool's processed text. The two the design rests on were re-fetched and match. If the desktop app stops reading `.claude/skills/`, R5.4 breaks; ADR 0007 says to re-check.
2. Exports from `check-lessons.mjs` touch sprint 01 code. The existing tests and the lessons suite, dev and holdout, must stay at 100%.
3. A missing block fails, so an adopter who already has an AGENTS.md sees verify fail until they run sync once. The message gives the one command. This is friction by design; the evaluator scores it.
4. Duplicate and conflict detection in the skill is the model's judgment, not code. Hill B measures triggering later.
