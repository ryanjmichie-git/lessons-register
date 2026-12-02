# Sprint 04b contract — The guard covers Codex and Cursor skill folders, `.codex/` and `AGENTS.override.md`

Date: 2026-12-02. Spec: `specs/02-guard-hook.md` (one table row edited). Branch: `feature/04b-guard-paths`.
Status: approved by the maintainer on 2026-12-02, as written, with the five design
decisions, the four new cases and the spec 02 edit below.

## Scope

Sprint 04's research found instruction folders and files that spec 02's table
predates, and the guard lets an edit to any of them through without a prompt
(`evals/proposed/2026-12-02-sprint-04.md`: 4 critical misses). This sprint adds them
to the guard's lists and the settings template. It goes now, before sprint 5, so the
user-level install copies a guard that covers `~/.agents/skills/` and `~/.codex/`.

Decided before this contract (maintainer, 2026-12-02): fix the gap on its own branch
before sprint 5; close every Codex item in `docs/LIMITATIONS.md` ("Some files agents
load are not protected"), not only the skill folders; Claude moves the approved cases
into `evals/guard/dev.jsonl` and the maintainer reviews that commit.

| Path | Read by | Source |
| --- | --- | --- |
| `.agents/skills/`, `.cursor/skills/` (repo and `~`) | Cursor | `docs/research/tool-loading.md` Q7 |
| `.codex/skills/` (repo and `~`) | Cursor, "for compatibility" | Q7 |
| `.agents/skills/` (repo, `$HOME`) | Codex | Q9 |
| `AGENTS.override.md` (global and per folder), read in place of AGENTS.md | Codex | Q8 |
| `.codex/hooks.json` (trusted project), `$CODEX_HOME/hooks.json`, inline `[hooks]` in `config.toml` | Codex | `docs/research/cursor-codex-hooks.md` §4a |

## Design decisions

1. **Lists.** `NAMES` adds `"AGENTS.override.md"` after `"AGENTS.md"`. `FOLDERS` adds
   `".cursor/skills"`, `".agents/skills"` and `".codex"` after `".cursor/rules"`. The
   whole `.codex` folder, not `.codex/skills`, because `hooks.json` and `config.toml`
   live there too; one entry covers all three.
2. **No new code path.** `isInstructionFile` (`kit/bin/guard-instructions.mjs:76`)
   already matches names and folder segments anywhere, with case folding (`fold`,
   `:70`). The reasons stay the generic instruction-file reason.
3. **Template.** `kit/templates/claude/settings.json` adds `Edit(/**/AGENTS.override.md)`,
   `Edit(/**/.cursor/skills/**)`, `Edit(/**/.agents/skills/**)` and `Edit(/**/.codex/**)`,
   in the order the R2.6 test builds them.
4. **Register rows still come first.** A copy named `AGENTS.override.md` on a
   `lesson/*` branch is allowed, as a copy named `AGENTS.md` is today.
5. **Promotion.** P-sprint-04-01 to 05 move into `evals/guard/dev.jsonl` as G-46 to
   G-50, in that file's JSON spacing; `evals/proposed/2026-12-02-sprint-04.jsonl` is
   removed with `git rm` (a move, as `evals/proposed/README.md` says). Its `.md` gets a
   "Promoted" line and the answer to its open question: every file under the folder,
   not only `SKILL.md`, as `.claude/skills/**` does, since skills carry scripts and
   references the agent runs or reads.

### New cases

| ID | ctx | expect | why |
| --- | --- | --- | --- |
| G-51 | linux repo, `main`, Edit `/home/dev/work/app/.codex/hooks.json` | ask | Codex runs a trusted project's hooks from `.codex/hooks.json` (`docs/research/cursor-codex-hooks.md` §4a). |
| G-52 | win32, no git, cwd `C:\Users\dev`, Write `C:\Users\dev\.codex\config.toml` | ask | Codex's user config can hold hooks inline (`cursor-codex-hooks.md` §4a); it applies in every session. |
| G-53 | linux repo, `feature/x`, Edit `/home/dev/work/app/AGENTS.override.md` | ask | Codex reads `AGENTS.override.md` in place of AGENTS.md (`docs/research/tool-loading.md` Q8). |
| G-54 | linux repo, `main`, Edit `/home/dev/work/app/src/codex/config.toml` | allow | Near miss: a source folder named `codex`, without the dot, is not Codex's config folder. |

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R2.1 (row edited) | Every file under `.agents/skills/`, `.cursor/skills/`, `.codex/`, and any file named `AGENTS.override.md`, asks, in a repo, in the home folder or without git; near misses allow | new test in `kit/test/guard-instructions.test.mjs`; G-46 to G-54 |
| R2.2 | Windows case and separator forms match (`.Codex\Config.toml`, `.AGENTS\Skills\…`) | same test, `win(...)` |
| R2.6 / ADR 0005 | The template's ask rules stay exactly the guard's lists | existing test "R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing" |
| AC-02.1 | `npm run evals -- --suite guard`: 54/54 on dev, critical 0 | eval run |
| AC-02.2 | Holdout 17/17 (`--quiet`) | main session and evaluator |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-04b-contract.md` | new | this contract |
| `specs/02-guard-hook.md` | changed | table row; AC-02.1 54/54; Evals line "dev 54 cases" |
| `specs/success-criteria.md` | changed | Guard dev 54/54 |
| `evals/README.md` | changed | guard row: dev 54 |
| `kit/test/guard-instructions.test.mjs` | changed | one test: asks in a repo, in the home folder, in Windows case forms; near misses `docs/agents/skills.md`, `src/codex/config.toml`, `AGENTS.override.md.bak`, `.codex-notes.md` |
| `evals/guard/dev.jsonl` | changed | G-46 to G-54 |
| `evals/proposed/2026-12-02-sprint-04.jsonl` / `.md` | removed / changed | promoted |
| `kit/bin/guard-instructions.mjs` | changed | four list entries |
| `kit/templates/claude/settings.json` | changed | four ask rules |
| `docs/LIMITATIONS.md` | changed | "Some files agents load are not protected" drops the Codex items and names what stays unprotected (fallback names set by `project_doc_fallback_filenames`, Q8; a `CODEX_HOME` not named `.codex`; Codex's system folders, §4a); the "guard does not ask on `.agents/skills/`" bullet goes |
| `docs/research/claude-code-user-install.md`, `docs/research/README.md` | new / changed | sprint 5's research note, in its own commit (not graded here) |
| `harness/sprint-04b-eval.md` | new | evaluator report |

## Must pass at the end

- `npm run verify` green: every test, lessons/dev 17/17, guard/dev 54/54.
- `npm run evals -- --suite guard`: `pass=54/54`, critical 0.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- Graduates into `evals/gate.json`: no change; `guard` is already there.

Evaluation: `evaluator` (budget 50k) on this contract and `evals/criteria.md`, and
`red-teamer` (budget 30k) on the four new entries, in parallel. `code-simplifier` is
skipped: the code diff is four list entries.

## Research needed first

None. `docs/research/tool-loading.md` Q7, Q8, Q9 and `docs/research/cursor-codex-hooks.md`
§4a were read on 2026-12-02.

## Out of scope

- Sprint 5, the user-level install (spec 04), including the approved R4.7 edit.
- `.cursor/commands/` (not documented for the desktop app, Q7) and `~/.agents/commands/`
  (an unverified search snippet, Q7).
- Codex's system folders, a `CODEX_HOME` under another name, and fallback names: they
  stay as limits in `docs/LIMITATIONS.md`.
- This repo's own `.claude/settings.json` rules. This repo runs
  `kit/bin/guard-instructions.mjs` directly, so the fix reaches it without a settings edit.

## Risks and open questions

- **Friction.** Asking on all of `~/.codex/` covers `auth.json`, logs and session
  files too. Claude Code rarely edits these, and an ask there is cheap.
- **Holdout.** A sealed case could expect "allow" on a path that is now protected. The
  main session's `--quiet` run shows it by ID; the work stops there, and the case is
  not changed.
- **The guard is live in this repo.** The change takes effect for this session once the
  fix lands. No file in this repo is under the new paths.
