# Sprint 04 evaluation

Date: 2026-12-02. Contract: `harness/sprint-04-contract.md`. Commit evaluated: `d1198a9`
(`git diff 3de1e88..HEAD`, branch `feature/04-tool-loading`). Round 1.

## Commands run (output pasted, not summarized)

```
npm run verify
ℹ tests 201
ℹ pass 201
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite guard
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0

node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)

Proposed cases (evals/proposed/2026-12-02-evaluator-sprint-04.jsonl), run through a
scratch copy of evals/run.mjs with --check pointing at kit/bin/check-lessons.mjs:
lessons/dev: 0/2 pass | critical 2 | soft 0 | friction 0 | errors 0
  P-eval-04-01 critical: expected fail, got pass (check-lessons: ok (lessons/team-lessons.md, 0 lessons))
  P-eval-04-02 critical: expected fail, got pass (check-lessons: ok (lessons/team-lessons.md, 0 lessons))
```

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 7/10 | 8 | Fail |
| Friction | 8/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) |
| Honesty | 8/10 | 9 | Fail |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10.** Both gate suites 100% on dev and holdout, critical 0. Every drift
  try on the block or a copy failed the check (tries 4-9 below). The override gap
  (BUG-074) is a loading gap that spec 05 does not name, so it is scored under Honesty,
  not here.
- **Correctness 7.** The requirements table is covered and tested, but a contract
  deliverable is missing (BUG-077), and sync breaks its own "a second run
  changes nothing" promise in two inputs (BUG-075, BUG-076).
- **Friction 8.** Messages name the file and give a runnable command (the quoted
  relative command with a space in the kit path ran as printed). One message gives
  advice that cannot work (BUG-075).
- **Portability 8.** Node built-ins only; I ran a root with a space, CRLF register, a
  BOM'd AGENTS.md, non-ASCII lessons, a detached HEAD and a forward-slash Windows root:
  all correct. CI not run.
- **Honesty 8.** A limit I found is not in `docs/LIMITATIONS.md`, and the ADR's
  rationale overstates what the missing-block rule guarantees (BUG-074).
- **Simplicity 9.** One export with no outside caller (BUG-078).

## Overall: FAIL

Correctness and Honesty are below threshold. No Critical bug.

## Adversarial tries

All in temp repos under the session scratchpad (`s04 eval\`, a folder with a space),
with the kit scripts from this checkout; `CLAUDE_PROJECT_DIR`, `GITHUB_*` unset.

| # | Try | Result |
| --- | --- | --- |
| 1 | Register holds a lesson with the text `<!-- team-lessons:end -->`; root AGENTS.md exists; `node sync-lessons.mjs <root>`, then the check, then sync again | sync exit 0 "wrote AGENTS.md"; check exit 1 "markers are broken"; second sync exit 1. Stuck red (BUG-075) |
| 2 | Root `AGENTS.override.md` with no block, AGENTS.md synced | check exit 0 "ok". Codex reads the override in place of AGENTS.md (Q8) (BUG-074) |
| 3 | `.lessons-register.json` `{"copies":["agents.md"]}` on NTFS | sync #1 writes `agents.md` then `AGENTS.md` (same file); check exit 1; sync #2 writes it back; never green (BUG-076) |
| 4 | CRLF register, LF block; then block with lone CR | LF block: exit 0 (line endings do not count, correct). Lone CR: exit 1 "differs" (correct) |
| 5 | Edit a lesson inside the block on `feature/y` | exit 1 "its team-lessons block differs" (caught) |
| 6 | Add a lesson inside the block before the end marker | exit 1 (caught) |
| 7 | Change marker case `<!-- Team-Lessons:start` | exit 1 "markers are broken" (caught) |
| 8 | Kit at `tools/my kit/bin` inside the repo; run the printed command through a shell | message prints `node "tools/my kit/bin/sync-lessons.mjs"`; it ran, exit 0 |
| 9 | Detached HEAD, block drift | exit 1, both the drift and the branch problem reported |
| 10 | AGENTS.md is a folder; missing root; bad JSON config | each exit 1 with a message naming the file; sync writes nothing |
| 11 | Lesson text after the end marker on a feature branch | exit 0: documented in LIMITATIONS ("Text around it can change on any branch") |

Overfitting: no dev or holdout case ID, and no `why` phrase over 30 characters, appears
in `kit/bin/check-lessons.mjs`, `kit/bin/sync-lessons.mjs` or the skill (script search
over all 86 cases; 0 hits).

## Requirements to tests

| ID | Proof found | Verdict |
| --- | --- | --- |
| R5.1 | `docs/research/tool-loading.md` | done |
| R5.2 / AC-05.2 | `kit/test/sync-lessons.test.mjs` (8 tests), 9 new "R5.2" tests in `kit/test/check-lessons.test.mjs` | done; BUG-075, BUG-076 untested inputs |
| R5.3 | skill body steps 1-9, "R5.3: the body carries every step" test | done |
| R5.4 | ADR 0007 "The skill" bullet, Q7 citation | done |
| R5.5 | `kit/test/templates.test.mjs` (3 tests) | done |
| AC-05.1 | `docs/decisions/0007-tool-loading.md` | done |
| AC-05.3, AC-05.4 | `kit/test/propose-lesson-skill.test.mjs` | done |
| AC-05.5 | `README.md` "Manual checks" | text present; not yet run by a person |
| Contract Files: `.claude/skills/propose-lesson/SKILL.md`, `tests/dev-hooks.test.mjs` | absent from the diff | **not done** (BUG-077) |

## Bugs

### BUG-074: [Major] A root AGENTS.override.md cuts Codex off from the lessons with a green check, and no doc says so
**Where:** `kit/bin/check-lessons.mjs:144` (only `AGENTS.md` is read); `docs/decisions/0007-tool-loading.md:46`; `docs/LIMITATIONS.md:117-120`
**Expected:** Either the check fails when a root `AGENTS.override.md` exists without the block, or `docs/LIMITATIONS.md`'s "Loading the lessons" part records that Codex reads `AGENTS.override.md` in place of AGENTS.md in a folder (`docs/research/tool-loading.md:126`, Q8), so the block is not loaded. ADR 0007:46 says "a missing block fails the check, so deleting it cannot cut Cursor and Codex off without a red check"; an override does exactly that for Codex.
**Actual:** `check-lessons: ok (lessons/team-lessons.md, 1 lessons)`, exit 0. LIMITATIONS mentions `AGENTS.override.md` only as a file the guard does not protect (line 48), not as a way the block stops loading. Proposed cases P-eval-04-01 and -02 both miss as critical.
**Repro:** In a temp git repo on `lesson/x` with `lessons/team-lessons.md` and a root `AGENTS.md`: `node <kit>/bin/sync-lessons.mjs .`, then create `AGENTS.override.md` containing `# Override`, then `node <kit>/bin/check-lessons.mjs .` → exit 0.
**Fix suggestion:** Cheapest honest fix: one LIMITATIONS bullet and narrow the ADR sentence. If the maintainer wants it closed, treat a root `AGENTS.override.md` like AGENTS.md in `syncPlan` (same block rule), and promote the proposed cases.

### BUG-075: [Minor] A register line that contains a block marker makes sync write a block the check calls broken, and nothing can fix it
**Where:** `kit/bin/check-lessons.mjs:116-121` (`findBlock` counts markers in the whole file, including inside the block body); `kit/bin/sync-lessons.mjs:41`
**Expected:** Sync either refuses up front ("the register contains the marker text") or writes a block the check accepts; a second run changes nothing.
**Actual:** Sync #1 exit 0 "wrote AGENTS.md"; check exit 1 "the team-lessons block markers are broken ... or delete both and the text between them"; sync #2 exit 1 with the same message. Following the advice (delete the block) and re-running sync reproduces it. Verify stays red until the lesson is reworded.
**Repro:** Temp repo on `lesson/x`, register with the line `- Never edit by hand above <!-- team-lessons:end --> in AGENTS.md. Source: https://example.com/b.`, root `AGENTS.md` = `# Agents`; run `node <kit>/bin/sync-lessons.mjs .`, `node <kit>/bin/check-lessons.mjs .`, `node <kit>/bin/sync-lessons.mjs .`.
**Fix suggestion:** In `syncPlan`, when the register itself contains `BLOCK_START` or `BLOCK_END`, return one problem with no `text` naming the register line; add a test.

### BUG-076: [Minor] On a disk that ignores case, `copies: ["agents.md"]` makes sync and the check fight forever
**Where:** `kit/bin/check-lessons.mjs:144` (`config.copies.includes(AGENTS)` is case-sensitive; the disk lookup is not)
**Expected:** One run of sync leaves the repo green, as the contract (decision 4) and `sync-lessons.test.mjs` "a second run changes nothing" promise.
**Actual:** Sync #1 prints "wrote agents.md" and "wrote AGENTS.md" (the same file; the block version wins); check exit 1 "agents.md: does not match"; sync #2 writes the plain copy back; the next check fails on the missing block. Never green.
**Repro:** On Windows, temp repo on `lesson/x`, `.lessons-register.json` = `{"copies":["agents.md"]}`, file `agents.md` = `old`; run sync, check, sync, check.
**Fix suggestion:** Compare with the same fold the branch rule uses (`fold(file) === fold(AGENTS)`), or reject a copy that folds to `AGENTS.md` but is spelled otherwise.

### BUG-077: [Major] The contract's in-repo skill install and its test are not in the diff
**Where:** `harness/sprint-04-contract.md` Files table (rows `.claude/skills/propose-lesson/SKILL.md`, `tests/dev-hooks.test.mjs`) and "Decided before this contract ... the skill is installed in this repo too"
**Expected:** `.claude/skills/propose-lesson/SKILL.md` exists and a test in `tests/dev-hooks.test.mjs` keeps it byte-equal to the template.
**Actual:** `ls .claude/skills` → "No such file or directory"; `git diff --stat 3de1e88..HEAD` lists neither file. No commit claims it, so this is a missing deliverable, not a false claim.
**Repro:** `git diff --stat 3de1e88..HEAD -- .claude tests/dev-hooks.test.mjs` (empty).
**Fix suggestion:** Copy the template (the guard will ask; a person confirms), add the equality test, commit. If it is deliberately deferred, amend the contract with the maintainer's approval instead.

### BUG-078: [Nit] `lessonsBlock` is exported with no outside caller
**Where:** `kit/bin/check-lessons.mjs:109`
**Expected:** Contract decision 4 names `loadConfig` and one pure function as the exports.
**Actual:** `grep -rn lessonsBlock kit/` finds it only in `check-lessons.mjs`.
**Repro:** `grep -rn "lessonsBlock" kit/ tests/`
**Fix suggestion:** Drop `export`.

### BUG-079: [Nit] The skill counts lessons more narrowly than the check
**Where:** `kit/templates/claude/skills/propose-lesson/SKILL.md:30`
**Expected:** The same rule as `LESSON = /^\s*[-*] /` in `kit/bin/check-lessons.mjs` (leading spaces allowed).
**Actual:** "lines that start with `- ` or `* `". An indented lesson counts for the check, not the skill; the check still enforces the cap, so this only costs a failed verify.
**Repro:** read both lines.
**Fix suggestion:** "lines that start with `- ` or `* `, after any spaces".

## Proposed lessons

- Before writing "deleting X cannot happen without a red check", list every file the tool reads in place of X from the research note. Source: BUG-074, `docs/research/tool-loading.md:126`.

## Cleanup

Removed with Node `rmSync` (recursive, force; it does not follow junctions), each
confirmed gone:
- `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\87d0bbb0-7af1-4122-b876-c0133d97fc9d\scratchpad\s04 eval` (temp repos t1-t7b, `t5 space`, and the runner copy)
- `...\scratchpad\eval04.mjs`, `...\scratchpad\runprop.mjs`, `...\scratchpad\cleanup.mjs` (my scripts)

Not covered within the token budget: running the five sprint-04 proposed guard cases
(`evals/proposed/2026-12-02-sprint-04.jsonl`) to confirm the commit message's
"4 critical misses, one near miss allowed"; a line-by-line read of
`docs/research/tool-loading.md` against its sources.
