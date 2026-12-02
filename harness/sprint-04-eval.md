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

## Round 2 (scoped, 2026-12-02)

Scope, as approved by the maintainer: `git diff d70c0b7..fcca301` (commits `c2bb81e`,
`fcca301`): `syncPlan` and the new `blockEntry` in `kit/bin/check-lessons.mjs`, one
condition in `kit/bin/sync-lessons.mjs`, their tests, ADR 0007, `docs/LIMITATIONS.md`,
`.claude/skills/propose-lesson/SKILL.md`, `tests/dev-hooks.test.mjs`. BUG-078 and
BUG-079 are known issues by the maintainer's choice and are not re-reported.

### Commands run (output pasted)

```
npm run verify            -> exit 0
ℹ tests 208
ℹ pass 208
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite lessons
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite guard
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45
npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)

Round 1 proposed cases (evals/proposed/2026-12-02-evaluator-sprint-04.jsonl), through
evals/run.mjs runLessons with kit/bin/check-lessons.mjs (id, expect, actual, result):
P-eval-04-01 fail fail pass | AGENTS.override.md: has no team-lessons block, ...
P-eval-04-02 fail fail pass | AGENTS.override.md: has no team-lessons block, ...
```

### Round 1 bugs, re-run

All in temp git repos (a `main` commit, then `lesson/x`) under the session scratchpad
folder `s04r2 eval\` (a path with a space), kit scripts from this checkout,
`CLAUDE_PROJECT_DIR`, `GITHUB_*`, `GIT_DIR`, `GIT_WORK_TREE` unset.

| Bug | Repro (round 1) | Round 2 result | Status |
| --- | --- | --- | --- |
| BUG-074 | sync, add `AGENTS.override.md` = `# Override`, check | check exit 1 "AGENTS.override.md: has no team-lessons block, so lessons/team-lessons.md does not reach Codex, which reads it in place of AGENTS.md."; sync writes it; check exit 0; sync again "nothing to change". Tests: "BUG-074" in `kit/test/check-lessons.test.mjs` and `kit/test/sync-lessons.test.mjs` | **Fixed** |
| BUG-075 | register line with `<!-- team-lessons:end -->`; sync, check, sync | sync exit 1 "lessons/team-lessons.md:4: this line holds the text that marks the lessons block in AGENTS.md, so the block cannot be told apart. Reword the line."; AGENTS.md unchanged (`"# Agents\n"`); check and sync #2 print the same line. Tests: both "BUG-075" | **Fixed** |
| BUG-076 | `copies: ["agents.md"]`, `agents.md` = `old`; sync, check, sync, check | sync "wrote agents.md" only; check exit 0; sync #2 "nothing to change"; check exit 0. Tests: both "BUG-076" | **Fixed** |
| BUG-077 | `git ls-files .claude/skills` | `.claude/skills/propose-lesson/SKILL.md` tracked; `cmp` with the template: identical; `tests/dev-hooks.test.mjs` "sprint 04: ... byte for byte" passes | **Fixed** |

### New tries aimed at the changed `syncPlan`

| # | Try | Result |
| --- | --- | --- |
| 1 | `copies: ["AGENTS.MD"]`, file `AGENTS.md` on NTFS | sync writes the copy only; check exit 1 "AGENTS.MD: the file on disk is named AGENTS.md. Use that exact name ..."; sync #2 "nothing to change". Red with the fix; stable |
| 2 | `copies: ["AGENTS.md "]` and `["AGENTS.md."]` (names Win32 trims) | Node creates literal files `AGENTS.md ` and `AGENTS.md.` beside AGENTS.md; check exit 0; sync #2 "nothing to change". AGENTS.md keeps its block. No harm |
| 3 | Override spelled `agents.override.md` on disk, no AGENTS.md | check exit 1 (no block); sync writes into the lower-case file; check exit 0 |
| 4 | `copies: ["AGENTS.override.md"]` with AGENTS.md | sync writes both; check exit 0; sync #2 "nothing to change" |
| 5 | `AGENTS.override.md` is a folder | check and sync exit 1 "AGENTS.override.md: cannot read it (EISDIR)." Names the file |
| 6 | `copies: ["AGENTS.md"]`, override without the block | check exit 1 on the override; sync fixes it; check exit 0 |
| 7 | Register line with the end marker in upper case, with no spaces, with the start marker; a lone-CR register | Upper-case and no-space variants are not markers to `findBlock` either: sync and check green and stable (consistent). Start marker and lone-CR register: refused at line 4 |
| 8 | `copies: ["AGENTS~1.MD"]` (the 8.3 short name of AGENTS.override.md) | sync rewrites the file on every run (BUG-080); the check stays red with the right fix |
| 9 | AGENTS.md with 34,812 bytes of text above the synced block | check exit 0 "ok". Codex stops at 32 KiB (Q8); see BUG-081 |

Overfitting: `grep -rn "P-eval\|hides the lessons block\|at most one file per folder" kit/`
finds nothing.

### Doc sentences read against the code

| Sentence | Backed? |
| --- | --- |
| LIMITATIONS:116-117 "Only the top folder's AGENTS.md and AGENTS.override.md carry the block" | Yes: `AGENTS` in `kit/bin/check-lessons.mjs:21`; tries 3, 6 |
| LIMITATIONS:117-118 Codex reads the override in place of AGENTS.md (Q8) | Yes: `docs/research/tool-loading.md:126` |
| LIMITATIONS:118-119 "Cursor and Codex also read these files in subfolders" | Partly: Q5 (`docs/research/tool-loading.md:92-93`) gives Cursor AGENTS.md only (BUG-083) |
| LIMITATIONS:123-125 a fallback file name; the check does not look at it | Yes: `docs/research/tool-loading.md:126,129`; `syncPlan` reads no fallback |
| LIMITATIONS:126-128 a marker line fails while an AGENTS file needs the block; harmless otherwise | Yes: `kit/bin/check-lessons.mjs:169-174`; test "BUG-075" |
| ADR 0007:20 table row (the override in its place) | Yes: Q8 |
| ADR 0007:29-30 a root override carries the block too | Yes |
| ADR 0007:31-33 the check fails "when a register line holds the marker text" | No: only when a root AGENTS file needs the block (BUG-082) |
| ADR 0007:48-51 "One way remains ...: deleting the whole AGENTS.md" | No: try 9 is a second way, already in LIMITATIONS:233-236 (BUG-081) |

### Scores, round 2

| Criterion | Score | Threshold | Pass/Fail | Rescored or carried |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Carried; gate suites re-run at 100% on dev and holdout, critical 0 |
| Correctness | 8/10 | 8 | Pass | Rescored |
| Friction | 8/10 | 8 | Pass | Carried; the new messages name the file and the fix |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) | Carried |
| Honesty | 8/10 | 9 | Fail | Rescored |
| Simplicity | 9/10 | 7 | Pass | Carried; `blockEntry` replaces the inline block logic, no new option |

- **Correctness 8.** BUG-074 to 077 are fixed, each with a test; verify is green at 208
  tests. One untested edge remains: a copy named by its 8.3 short name makes sync
  rewrite a file on every run (BUG-080), though the check stays red with the right fix.
- **Honesty 8.** The commit subjects claim only what the diff holds. But the rewritten
  ADR rationale again claims an exhaustive guarantee the kit does not give (BUG-081), in
  the same sentence round 1's BUG-074 flagged, and a second ADR sentence states a failure
  the check does not raise (BUG-082). LIMITATIONS has every limit; the ADR contradicts it.

### Overall, round 2: FAIL

Honesty is below threshold. No Critical bug. The Honesty fixes are sentence edits.

### Bugs, round 2

#### BUG-080: [Minor] A copy named by an 8.3 short name makes sync rewrite AGENTS.override.md on every run
**Where:** `kit/bin/check-lessons.mjs:165` (`fold` compares names, not files); `kit/bin/sync-lessons.mjs:36-44` (sync never runs the check's `checkSpelling`)
**Expected:** "a second run changes nothing" (`kit/test/sync-lessons.test.mjs` "BUG-076"), or sync refuses a configured name that is not the file's own, as the check does.
**Actual:** sync #1 "wrote AGENTS~1.MD", "wrote AGENTS.override.md" (the same file; the block wins); sync #2 "wrote AGENTS~1.MD" (the plain copy wins); sync #3 "wrote AGENTS.override.md". The check stays red with "AGENTS~1.MD: the file on disk is named AGENTS.override.md. Use that exact name ...", and following it fixes the repo.
**Repro:** On Windows with 8.3 names on: temp repo on `lesson/x` with `lessons/team-lessons.md` and `AGENTS.override.md` = `# O`; `cmd /c dir /x` to read the short name (here `AGENTS~1.MD`); `.lessons-register.json` = `{"copies":["AGENTS~1.MD"]}`; run `node <kit>/bin/sync-lessons.mjs .` three times.
**Fix suggestion:** This is the second bug of one class (a copy that reaches an AGENTS file by another name, after BUG-076). Close the class rather than patch it: have sync run the check's spelling check on `copies` first and write nothing when a name is not the file's own.

#### BUG-081: [Minor] ADR 0007 says one way remains to cut Codex off with a green check; there is a second
**Where:** `docs/decisions/0007-tool-loading.md:48-51`
**Expected:** The rationale names every way it knows, or does not claim a count. `docs/LIMITATIONS.md:233-236` already records that Codex stops at 32 KiB (`project_doc_max_bytes`, Q8).
**Actual:** "One way remains (`docs/LIMITATIONS.md`): deleting the whole AGENTS.md." Text above the block that pushes it past 32 KiB keeps the check green: an AGENTS.md of 35,016 bytes with the block at byte 34,812 gives `check-lessons: ok (lessons/team-lessons.md, 1 lessons)`, exit 0.
**Repro:** Temp repo on `lesson/x` with the register and `AGENTS.md` = `# Agents`; `node <kit>/bin/sync-lessons.mjs .`; insert 34 KB of text after the heading; `node <kit>/bin/check-lessons.mjs .` → exit 0.
**Fix suggestion:** "Two ways remain (`docs/LIMITATIONS.md`): deleting the whole AGENTS.md, and text above the block that pushes it past Codex's 32 KiB." Or drop the count.

#### BUG-082: [Minor] ADR 0007 says a marker line in the register fails the check; it fails only when an AGENTS file needs the block
**Where:** `docs/decisions/0007-tool-loading.md:31-33`; code at `kit/bin/check-lessons.mjs:169-174`
**Expected:** The condition `docs/LIMITATIONS.md:126-128` states ("while an AGENTS file needs the block").
**Actual:** The ADR lists "when a register line holds the marker text" with the unconditional failures. With no root AGENTS file, or with AGENTS.md as a configured copy, the check passes (test "BUG-075" asserts `drift(t, {}, register).code === 0`).
**Repro:** Read the last assertion of the "BUG-075" test in `kit/test/check-lessons.test.mjs` next to ADR 0007:31-33.
**Fix suggestion:** "...; when a register line holds the marker text and an AGENTS file needs the block; ..."

#### BUG-083: [Nit] LIMITATIONS says Cursor reads AGENTS.override.md in subfolders
**Where:** `docs/LIMITATIONS.md:118-119`
**Expected:** Q5 (`docs/research/tool-loading.md:92-93`) documents AGENTS.md for Cursor, not the override.
**Actual:** "Cursor and Codex also read these files in subfolders", where "these files" are AGENTS.md and AGENTS.override.md.
**Repro:** `grep -n "override" docs/research/tool-loading.md` (Q8, Codex, only).
**Fix suggestion:** "Cursor and Codex also read AGENTS.md in subfolders, and Codex the override; ..."

### Proposed cases, round 2

None. Every new try that matters to the check is red already, or is a documented limit
(try 9). BUG-080 needs a sync step, which the lessons runner does not have; its test
belongs in `kit/test/sync-lessons.test.mjs`.

### Proposed lessons, round 2

- When a fix rewrites a sentence that claims a guarantee, check the new sentence against every limit in `docs/LIMITATIONS.md` before committing. Source: BUG-081, `docs/decisions/0007-tool-loading.md:48-51` against `docs/LIMITATIONS.md:233-236`.

### Cleanup, round 2

Removed with Node `rmSync` (recursive, force), each confirmed gone:
- `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\87d0bbb0-7af1-4122-b876-c0133d97fc9d\scratchpad\s04r2 eval` (temp repos r074, r075, r076, n1, n2sp, n2dot, n3 to n6, n7case, n7nospace, n7start, n7cr, n8)
- `...\scratchpad\r2.mjs`, `...\scratchpad\r2b.mjs`, `...\scratchpad\r2c.mjs` (my scripts), and `...\scratchpad\round2.md` (this section's draft)

Not covered: the five sprint-04 guard cases in `evals/proposed/2026-12-02-sprint-04.jsonl`
(out of scope, carried from round 1); CI. Tokens: within the ~60k budget.

## Round 3 (scoped, 2026-12-02)

Scope, as approved by the maintainer: `git diff bdf7c59..7835455` (commit `7835455`):
`misspelled` in `kit/bin/check-lessons.mjs`, its call in `kit/bin/sync-lessons.mjs`, two
tests in `kit/test/sync-lessons.test.mjs`, ADR 0007, `docs/LIMITATIONS.md`. BUG-078 and
BUG-079 are known issues by the maintainer's choice and are not re-reported.

### Commands run (output pasted)

```
npm run verify            -> exit 0
ℹ tests 210
ℹ pass 210
ℹ fail 0
ℹ skipped 0               (both BUG-080 tests ran on this disk; neither skipped)
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45

npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
```

The dev scores above are the gate run inside `npm run verify`.

### Round 2 bugs, re-run

Temp folders under the session scratchpad folder `s04r3 eval\` (a path with a space),
kit scripts from this checkout, `GITHUB_HEAD_REF=lesson/x`; `CLAUDE_PROJECT_DIR`, other
`GITHUB_*`, `GIT_DIR`, `GIT_WORK_TREE` unset.

| Bug | Round 3 result | Status |
| --- | --- | --- |
| BUG-080 | `copies: ["AGENTS~1.MD"]` (short name read with `cmd /c dir /x`), sync three times: each exit 1 "AGENTS~1.MD: the file on disk is named AGENTS.override.md. Use that exact name ... // sync-lessons: nothing was written."; the file stays `"# O\n"`; check exit 1 with the same line. Tests: both "BUG-080" in `kit/test/sync-lessons.test.mjs` | **Fixed** |
| BUG-081 | ADR 0007:51-53 no longer claims a count; it points to `docs/LIMITATIONS.md` "Loading the lessons" (lines 114 and 233 both carry that title; deletion at 121-123, 32 KiB at 236-239) | **Fixed** |
| BUG-082 | ADR 0007:33-34 "while one of those files needs the block" matches `kit/bin/check-lessons.mjs:165-174` (only root AGENTS files that exist and are not copies) | **Fixed** |
| BUG-083 | LIMITATIONS:118-120 "Cursor and Codex also read AGENTS.md in subfolders, and Codex the override there too": `docs/research/tool-loading.md:126` (Codex checks `AGENTS.override.md` per folder) | **Fixed** |

### New tries aimed at the spelling gate in sync

| # | Try | Result |
| --- | --- | --- |
| 1 | `lessonsPath: "Lessons/Team-Lessons.md"`, file `lessons/team-lessons.md` | sync exit 1 "... nothing was written."; AGENTS.md unchanged; check exit 1, same line. Good |
| 2 | Config file on disk as `.Lessons-Register.json` | sync exit 1, nothing written; check exit 1. Good (the "Use that exact name in .lessons-register.json" wording is odd for the config file itself; pre-existing, not reported) |
| 3 | `copies: ["DOCS/new.md"]`, folder `docs/` exists, `new.md` does not | sync **exit 0 "wrote DOCS/new.md"** into `docs/new.md`; check then exit 1 "DOCS/new.md: the file on disk is named docs/new.md ..."; sync #2 refuses. BUG-084 |
| 4 | `lessonsPath` through the 8.3 short name of its folder (`LESSON~1/team-lessons.md`) | sync exit 1, nothing written; check exit 1. Good |
| 5 | `copies: ["docs/../AGENTS.md"]` | `gitPath` normalizes it to `AGENTS.md`, the documented whole-copy case (BUG-076). Not a bug |
| 6 | `copies: ["c.md", "C.md"]`, neither exists | sync **exit 0 "wrote c.md // wrote C.md"** (one file, two names); check exit 1 "C.md: the file on disk is named c.md"; sync #2 refuses. BUG-084 |
| 7 | Folder made case-sensitive with `fsutil file setCaseSensitiveInfo`; `copies: ["DOCS/Copy.md"]` beside `docs/copy.md` | sync creates a separate `DOCS/Copy.md`; check exit 0. Correct: on such a folder they are two files, as on Linux |

Overfitting: `grep -rn "P-eval\|s04r\|AGENTS~1" kit/` finds nothing.

### Sentences the diff changes, read against the code

| Sentence | Backed? |
| --- | --- |
| LIMITATIONS:118-120 subfolders (Cursor AGENTS.md, Codex the override too) | Yes: `docs/research/tool-loading.md:126`; Q5 per round 2 |
| LIMITATIONS:166-167 "is reported, and sync writes nothing until the name is the file's own" | Partly: true for a file that exists; a new file whose folder is named in other case is written once (try 3) (BUG-084) |
| LIMITATIONS:239 "The lesson check does not measure the size, so it stays green" | Yes: no size test in `kit/bin/check-lessons.mjs`; round 2's 35 KB try |
| ADR 0007:33-34 marker text "while one of those files needs the block" | Yes: `kit/bin/check-lessons.mjs:165-174` |
| ADR 0007:51-53 the uncovered ways are listed in LIMITATIONS "Loading the lessons" | Yes: LIMITATIONS:121-123, 236-239 |
| Code comment `kit/bin/check-lessons.mjs:73` "Sync runs this first too, so it never writes one file under two names" | No: try 6 writes one file as `c.md` and `C.md` in one run (BUG-084) |
| Commit subject "sync writes nothing while a configured name is not the file's own" | Partly: tries 3 and 6 |

### Scores, round 3

| Criterion | Score | Threshold | Pass/Fail | Rescored or carried |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Carried; gate suites re-run at 100% on dev and holdout, critical 0 |
| Correctness | 8/10 | 8 | Pass | Rescored |
| Friction | 8/10 | 8 | Pass | Carried; the sync refusal names the file, its real name and "nothing was written" |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) | Carried; the 8.3 test skips off Windows and on disks without short names |
| Honesty | 8/10 | 9 | Fail | Rescored |
| Simplicity | 9/10 | 7 | Pass | Carried; one exported function replaces a private one, no new option |

- **Correctness 8.** BUG-080 is fixed with two tests that ran here; verify is green at
  210 tests. The gate checks only names that already exist, so a configured name that
  is not its own still gets one write when the file is new (BUG-084). The check is red
  right after with the right fix, and sync refuses from then on.
- **Honesty 8.** BUG-081 to 083 are fixed and the ADR now matches LIMITATIONS. But the
  diff adds two unconditional claims the code does not meet: the code comment "never
  writes one file under two names" (try 6 does exactly that) and LIMITATIONS "sync
  writes nothing until the name is the file's own" (try 3); and this limit is not in
  `docs/LIMITATIONS.md`. That is more than "one small claim lacks a citation".

### Overall, round 3: FAIL

Honesty is below threshold. No Critical bug: nothing protected gets through, and the
check is red after the one stray write. A two-sentence doc fix, or the small code fix
below, clears it.

### Bugs, round 3

#### BUG-084: [Minor] Sync writes a new file under a name that is not its own, which the new comment and LIMITATIONS say it never does
**Where:** `kit/bin/check-lessons.mjs:76` (`misspelled` skips every name that does not exist yet); claims at `kit/bin/check-lessons.mjs:73` and `docs/LIMITATIONS.md:166-167`
**Expected:** "it never writes one file under two names" (comment); "sync writes nothing until the name is the file's own" (LIMITATIONS).
**Actual:** (a) `copies: ["DOCS/new.md"]` with a `docs/` folder: sync exit 0 "sync-lessons: wrote DOCS/new.md", and the file lands as `docs/new.md`; the check is then exit 1 "DOCS/new.md: the file on disk is named docs/new.md". (b) `copies: ["c.md", "C.md"]`, neither present: sync exit 0 "sync-lessons: wrote c.md", "sync-lessons: wrote C.md", one file on disk; the check is then exit 1 "C.md: the file on disk is named c.md". In both, sync #2 refuses with "nothing was written".
**Repro:** On NTFS (case-insensitive): temp folder with `lessons/team-lessons.md` (one valid lesson) and `docs/keep.md`; `.lessons-register.json` = `{"copies":["DOCS/new.md"]}`; `node <kit>/bin/sync-lessons.mjs .` → exit 0, "wrote DOCS/new.md"; `GITHUB_HEAD_REF=lesson/x node <kit>/bin/check-lessons.mjs .` → exit 1. For (b), `{"copies":["c.md","C.md"]}` with no `c.md`.
**Fix suggestion:** This is the third bug of one class (BUG-076, 080, 084: a configured name that reaches a file by another spelling). Either close the class in code: in `misspelled`, check each leading part that exists (not only whole files that exist), and flag two configured names that `fold` to the same name; or narrow the two sentences to "a file that exists" and add the one-write case to `docs/LIMITATIONS.md`. The code fix makes the sentences true; the doc fix alone is enough for Honesty.

#### BUG-085: [Nit] The 8.3 test's pattern does not escape the dot it means to escape
**Where:** `kit/test/sync-lessons.test.mjs:198`
**Expected:** `short.replace(".", "\\.")` (and `\\.` in the template literal), so the regex matches the short name literally.
**Actual:** `"\."` in a JS string is `"."`, and `\.` in a template literal is `.`, so each `.` in the pattern matches any character. The test still passes for the right reason here; it is only looser than written.
**Repro:** Read line 198; in a script file, `console.log("a.b".replace(".", "\."))` prints `a.b`.
**Fix suggestion:** Escape with `"\\."`, or check with `r.out.startsWith(...)` instead of a regex.

### Proposed cases, round 3

None. BUG-084 needs a sync step, which the lessons runner does not have; its test
belongs in `kit/test/sync-lessons.test.mjs`.

### Proposed lessons, round 3

- When a fix adds "never" or "nothing" to a comment or doc, run one try where the input does not exist yet before committing. Source: BUG-084, `kit/bin/check-lessons.mjs:73,76`.

### Cleanup, round 3

Removed with Node `rmSync` (recursive, force), each confirmed gone:
- `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\87d0bbb0-7af1-4122-b876-c0133d97fc9d\scratchpad\s04r3 eval` (temp folders b080, a1 to a6, a7, a7b; a7b was case-sensitive)
- `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\87d0bbb0-7af1-4122-b876-c0133d97fc9d\scratchpad\r3.mjs`, `...\scratchpad\round3.md`, `...\scratchpad\finish.mjs` (my scripts and this section's draft)

Not covered: CI (no push approved); the five sprint-04 guard cases in
`evals/proposed/2026-12-02-sprint-04.jsonl` (out of scope, carried); tries ran in plain
folders with `GITHUB_HEAD_REF`, not in git repos. Tokens: within the ~50k budget.


## Round 4 (scoped, 2026-12-02)

Scope, approved by the maintainer past `/sprint`'s limit: `git diff 1e6d99c..eb8763b`
only. One comment line in `kit/bin/check-lessons.mjs:73` and the "Path case and short
names" bullet in `docs/LIMITATIONS.md:165-172`. No code changed. Honesty rescored; the
other five criteria carried from round 3.

### Commands

- `git diff 1e6d99c..eb8763b` → two files, the two sentences above.
- BUG-084 repro, once, in a scratch subfolder (`scratchpad\r4.mjs`), on NTFS:
  - (a) `copies: ["DOCS/new.md"]`, `docs/keep.md` present: sync exit 0 "wrote DOCS/new.md"; on disk `docs/new.md`; check exit 1 "DOCS/new.md: the file on disk is named docs/new.md"; sync #2 exit 1 "nothing was written".
  - (b) `copies: ["c.md", "C.md"]`, neither present: sync exit 0 "wrote c.md // wrote C.md"; one file `c.md` on disk; check exit 1 "C.md: the file on disk is named c.md"; sync #2 exit 1 "nothing was written".
- `npm run verify` → exit 0: 210/210 tests, lessons/dev 17/17, guard/dev 45/45, critical 0.

### Sentences the diff changes, read against the code

| Sentence | Backed? |
| --- | --- |
| `kit/bin/check-lessons.mjs:73` "Sync runs this first too. It checks only names whose file exists." | Yes: `kit/bin/sync-lessons.mjs:33` calls `misspelled` before any write (`:44-45`); `misspelled` filters with `existsSync` (`check-lessons.mjs:76`) |
| LIMITATIONS:165-167 "For a file that exists, sync writes nothing until the configured name is the file's own." | Yes: round 3 tries 1, 2 and 4; sync #2 in (a) and (b) above |
| LIMITATIONS:167-170 "A copy that does not exist yet is not checked before sync first writes it: with `DOCS/new.md` ... lands as `docs/new.md`, and ... (`c.md`, `C.md`) are written to one file." | Yes: repro (a) and (b) above, exactly |
| LIMITATIONS:170-172 "The check then reports the file's own name, and sync writes nothing more until it is fixed." | Yes: check exit 1 naming `docs/new.md` / `c.md`; sync #2 exit 1 "nothing was written" in both |

The bullet stays under its "On Windows" lead, which is where (a) and (b) happen; round 3
try 7 shows a case-sensitive folder behaves as Linux does. No sentence in the diff
claims more than the repro shows.

BUG-084: **fixed** (by narrowing the two sentences, as the maintainer chose; the code
behavior is unchanged and now documented as a limit). BUG-078, 079 and 085 are known
and not re-reported.

### Scores, round 4

| Criterion | Score | Threshold | Pass/Fail | Rescored or carried |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Carried from round 3; gate suites at 100% in this round's verify, critical 0 |
| Correctness | 8/10 | 8 | Pass | Carried from round 3 |
| Friction | 8/10 | 8 | Pass | Carried from round 3 |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) | Carried from round 3 |
| Honesty | 9/10 | 9 | Pass | Rescored |
| Simplicity | 9/10 | 7 | Pass | Carried from round 3 |

- **Honesty 9.** Both claims BUG-084 named are now narrowed to what the code does, and
  the one-write case is in `docs/LIMITATIONS.md` with both examples, each confirmed by
  the repro. Not 10: the known issues (BUG-078, 079, 085) are carried, and this round
  checked only the diff's sentences.

### Overall, round 4: PASS

Every criterion meets its threshold; no Critical bug. No new bug (next number stays
BUG-086).

### Cleanup

- The repro's temp folder `scratchpad\s04r4` was removed with `rmSync` inside the script.
- Left in the scratchpad: `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\87d0bbb0-7af1-4122-b876-c0133d97fc9d\scratchpad\r4.mjs`, `...\scratchpad\round4.md` (my script and this section's draft).

Not covered: CI (no push approved); any code outside the diff. Tokens: within the ~15k budget.
