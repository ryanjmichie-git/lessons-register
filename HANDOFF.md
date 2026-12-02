# Handoff

Date: 2026-12-02. Sprint 04 merged (pull request #4, `b5152c8`, CI green on
windows-latest and ubuntu-latest). Sprint 04b, a spec 02 follow-up: the guard covers
the skill folders Cursor and Codex load, `.codex/` and `AGENTS.override.md`; the red
team found a Windows stream bypass, fixed in two rounds. Contract, build, three
evaluator rounds (PASS, FAIL, PASS), one red-teamer run. Claude Code 2.1.292 on
Windows 11, Node 24.14.1, git 2.53.0.windows.1. Branch `feature/04b-guard-paths`, 21
commits on `main` (`b5152c8`), plus the handoff commits. Pushed; pull request #5 is open,
CI green on both legs; not merged.

## Built

- `d3773d4` docs: contract approved (`harness/sprint-04b-contract.md`, 5 design decisions, 4 new cases).
- `0082b75` docs: sprint 5's research note `docs/research/claude-code-user-install.md` (docs-researcher); not graded in 04b.
- `009a569` docs: spec 02 row lists `AGENTS.override.md`, `.cursor/skills/`, `.agents/skills/`, `.codex/`.
- `f3e6eb6` test, `d3814a2` eval (P-sprint-04-01..05 → G-46..G-50; new G-51..G-54), `1b33297` fix (lists and template), `4538912` docs (LIMITATIONS).
- `52567eb` eval round 1 PASS (BUG-086, 087); `5f05f1c` red-teamer: P-redteam-04b-01..11, 01..04 fail (`::$INDEX_ALLOCATION`).
- `a7f7aa5` spec R2.2; `565c5ce` test; `c59b664` eval (→ G-55..G-65); `9101bf7` fix: on Windows each path part is cut at its first colon; `65ff928` docs (stream rule, BUG-086, 087).
- `3dc5964` eval round 2 FAIL (BUG-088 [Critical]: the cut ran before `.` and `..` were resolved).
- `2e806d2` spec R2.2; `bcdd895` test; `1b6c52a` eval (→ G-66..G-68); `cf004ab` fix: resolve first, then cut and trim; `b567fa6` docs.
- `658ca55` eval round 3 PASS (BUG-089 [Minor], predates the diff).

Commit messages that are wrong (history not rewritten):

- `658ca55`: says `\?\UNC\localhost\C$`; the path is `\\?\UNC\localhost\C$` (a heredoc dropped a backslash).

## Test status

```
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 213
ℹ pass 213
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
verify exit=0

> node evals/run.mjs
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=0
```

Holdout, run by the main session with `--quiet`, at `b567fa6`:

```
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Round 3 (scoped, `harness/sprint-04b-eval.md`): PASS, Protection 10, Correctness 9,
Friction 9, Portability 8 (CI not run), Honesty 9, Simplicity 10.

Subagent tokens (harness count; the agents' own estimates were lower): docs-researcher
82.1k (budget 45k); evaluator round 1 72.4k (50k), round 2 75.7k (45k), round 3 84.1k
(60k); red-teamer 54.2k (30k). code-simplifier not run.

CI on pull request #5 (run 46984117817, at `dc0257e`): both legs pass, guard/dev 68/68
and lessons/dev 17/17 on each. windows-latest 213 tests, 213 pass, 0 skipped;
ubuntu-latest 213 tests, 202 pass, 0 fail, 11 skipped (nine "Windows only", two need a
disk that ignores case; none from this branch).

## Decisions

- Fix the skill-folder gap on its own branch before sprint 5, and close every Codex item in LIMITATIONS: `AGENTS.override.md` and the whole `.codex/` folder, not only `.codex/skills/` (maintainer).
- Every file under the new folders asks, not only `SKILL.md`, as `.claude/skills/**` does: skills carry scripts and references (contract decision 5).
- Claude moves approved cases into `evals/guard/dev.jsonl` and the maintainer reviews the commit (maintainer). Dev went 45 → 54 → 65 → 68; spec 02 AC-02.1, `specs/success-criteria.md` and `evals/README.md` carry 68.
- Windows stream suffixes: the class rule, not a patch for `::$INDEX_ALLOCATION` (maintainer; the second bug of the class after `::$DATA`). Cost: a named stream such as `CLAUDE.md:notes` now asks, and on the register is denied off a `lesson/*` branch.
- BUG-088: follow Windows' order (resolve `.` and `..`, then cut and trim) (maintainer). Judging two readings was rejected: both allow `.codex::$INDEX_ALLOCATION\.:x\..\config.toml`, which NTFS writes as `.codex\config.toml` (reproduced).
- BUG-086 and 087 fixed in LIMITATIONS (maintainer). 087's sentence says only what the code does: no research note says what Codex keeps in `~/.codex/`.
- code-simplifier skipped (contract: the diff was four list entries). After the fix rounds the kit code diff is 22 changed lines in `normalize()` and the lists.
- For sprint 5 (asked this session): the installer skips Cursor and R4.7 is edited to say so (ADR 0006), in sprint 5's contract commit; the install merges the hook only, no ask rules (maintainer).

## Artifacts

- `kit/bin/guard-instructions.mjs` (`NAMES`, `FOLDERS`, `normalize()`); `kit/templates/claude/settings.json`; `kit/test/guard-instructions.test.mjs` (three new tests).
- `evals/guard/dev.jsonl` G-46..G-68; promoted notes `evals/proposed/2026-12-02-sprint-04.md`, `2026-12-02-redteam-04b.md`, `2026-12-02-evaluator-sprint-04b.md` (their `.jsonl` removed).
- `specs/02-guard-hook.md` (row, R2.2, AC-02.1), `specs/success-criteria.md`, `evals/README.md`, `docs/LIMITATIONS.md`.
- `harness/sprint-04b-contract.md`, `harness/sprint-04b-eval.md` (rounds 1 to 3).
- `docs/research/claude-code-user-install.md` and its row in `docs/research/README.md`.

## Proposed lessons

- Run the red-teamer after any guard change even when the evaluator passes: round 1 passed after 56 tries and missed `::$INDEX_ALLOCATION`. Source: `harness/sprint-04b-eval.md` (round 1) and `evals/proposed/2026-12-02-redteam-04b.md`.
- When a path rewrite mimics Windows, do it in Windows' order (`.` and `..` first) and test dots-only names. Source: BUG-088 in `harness/sprint-04b-eval.md` (round 2).
- Write commit messages that contain a backslash to a file and use `git commit -F <file>`. It recurred a third time (`658ca55`); a recurring lesson becomes a check. Source: `git show 658ca55`.
- Report subagent tokens from the harness count, not the agent's estimate: the evaluator estimated 45k, 45k and 60k against harness counts of 72.4k, 75.7k and 84.1k. Source: `HANDOFF.md` "Subagent tokens", 2026-12-02.
- Carried, not yet promoted: every item in the previous handoff's list (`git show 00b6e90:HANDOFF.md`, "Proposed lessons").

## What's next

1. The maintainer reviews and merges pull request #5 (https://github.com/ryanjmichie-git/lessons-register/pull/5); the promotion commits to review are `d3814a2`, `c59b664`, `1b6c52a`. Known issues in its body: BUG-089; the `658ca55` subject.
2. Done on this branch: `hillclimb/program.md:44` now says "Stop when dev passes every case", with no count (maintainer).
3. BUG-089 [Minor]: the register through `\\?\UNC\localhost\C$\...` asks ("could not decide") instead of deny; the git lookup fails on that form. Maintainer: fix it after sprint 5, on its own branch; sprint 5's docs commit adds it to `docs/LIMITATIONS.md`.
4. Sprint 5: spec 04, the user-level install (`kit/bin/install-guard.mjs`), from the updated `main`. Contract `harness/sprint-05-contract.md` in plan mode, with the two decisions above and `docs/research/claude-code-user-install.md`: no documented hooks folder under `~/.claude`; only `${CLAUDE_PROJECT_DIR}` and plugin variables are substituted, so the installer writes an absolute path; a settings file that fails validation is not applied (a dialog in an interactive session, skipped under `-p`); `disableAllHooks` and `allowManagedHooksOnly` turn user hooks off; a hook added to user settings takes effect in the running session.
5. Carried from the previous handoff: the manual checks (AC-05.5, the "repo is red" `systemMessage`, the sprint 02 checks, Cursor loading the block and `.claude/skills/`); upgrade Claude Code to v2.1.295+ and add `"onFailure": "block"` to this repo's guard entry; promote the other proposed cases (`evals/proposed/2026-12-01-evaluator.*`, `2026-12-02-evaluator.*`, `-sprint-02.*`, `-evaluator-sprint-03.*`, `-evaluator-sprint-04.*`); housekeeping (`%TEMP%\stop verify 68Rfuq`, `stop verify vqISMr`, the `%TEMP%\lessons-eval-*` leak, the round 3 evaluator's empty folder `scratchpad\r3n` that it could not delete).
