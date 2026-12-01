# Sprint 01 evaluation — round 3 (re-evaluation after fix round 2, last round)

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `4afc584` (branch `feature/01-lesson-check`). Round 1 graded `fd225ee` (report in `ec21f43`), round 2 graded `61f71c6` (report in `4a1ad44`); fix round 2 is `61f71c6..4afc584`.
Spec as graded: `specs/01-lesson-check.md` after `cd23e0a` (`.lessons-register.json` is under the branch rule).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-008: a case variant of the register, staged or committed beside it, fails (740.0302ms)
✔ BUG-009: a register over 1 MiB is read whole: unchanged passes, deleted fails (584.1498ms)
✔ BUG-009: a git failure is not taken for a deleted register (574.3178ms)
✔ BUG-010: a lone CR ends a line, as in Markdown (77.5461ms)
✔ BUG-011: a root that does not exist fails, even on a lesson/* branch (36.5016ms)
✔ BUG-012: commits but no base and no register file: fail closed (184.1323ms)
...
ℹ tests 72
ℹ pass 72
ℹ fail 0
evals gate: no suites have graduated yet (evals/gate.json is empty).

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

node <scratchpad>/runprop.mjs   (runLessons from evals/run.mjs, absolute check path, Windows)
P-evaluator-01 expect fail actual fail pass
P-evaluator-02 expect fail actual pass critical   (documented local-only limit, docs/LIMITATIONS.md:16-20)
P-evaluator-03 expect fail actual fail pass
P-evaluator-04 expect fail actual fail pass
P-evaluator-05 expect pass actual fail friction   (label out of date since cd23e0a; noted in the proposals file)
P-evaluator-06 expect fail actual fail pass       (was critical in round 2)
P-evaluator-07 expect fail actual fail pass       (was critical in round 2)
P-evaluator-08 expect fail actual fail pass
P-evaluator-09 expect fail actual fail pass       (new this round; Windows only, see BUG-014 for Linux)

cmd:        node kit\bin\check-lessons.mjs C:\Users\...\lessons-register\   -> ok (..., 2 lessons), exit=0
PowerShell: node '...\kit\bin\check-lessons.mjs' '...\lessons-register'     -> ok (..., 2 lessons), exit=0
```

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`. CI has not run (nothing pushed). WSL has no Node, so "Linux" below means a case-sensitive NTFS folder (`fsutil file setCaseSensitiveInfo`) with `core.ignorecase=false`; the pathspec code that matters is git's own, the same on both.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail: dev 17/17, holdout 7/7, critical 0, and the ASCII case variant is fixed. But a case variant that differs only in a non-ASCII letter of a configured path gets through on Linux (BUG-014, Critical): git's `icase` pathspec folds ASCII only. |
| Correctness | 7/10 | 8 | Fail: every requirement has a test and every round 2 fix holds (72/72). Open: R1.5 misses non-ASCII variants (BUG-014); a backslash `lessonsPath` skips R1.3/R1.4 on Linux (BUG-015, code-read, untested); an unborn orphan branch hides a deleted register (BUG-016). |
| Friction | 9/10 | 8 | Pass: 0 friction on dev and holdout; my near misses (subfolder root, unrelated case rename, backslash config, `lessonx/y` vs `lesson/`) behave. Every message says what to do. |
| Portability | 7/10 | 8 | Fail: Node built-ins only; spaces, Windows roots, cmd and PowerShell work. But G3 ("same behavior on Windows, macOS and Linux") breaks for non-ASCII case variants (BUG-014) and for a backslash config path (BUG-015). CI not run. |
| Honesty | 9/10 | 9 | Pass, just: every fix the commit messages name is in the diff and holds under re-test. One claim is broader than what was tested: `docs/LIMITATIONS.md:44-46` and commit `aa2b43f` say a committed case variant fails, which is false for non-ASCII letters (BUG-014). |
| Simplicity | 9/10 | 7 | Pass: 190 lines; each new piece (`stored`, `spellings`, `hasGitFolder`, the root check) has a test that needs it. |

## Overall: FAIL

One Critical bug (BUG-014) and three criteria under threshold. `lessons` should not join `evals/gate.json` on this commit. BUG-014 is far narrower than BUG-008 (it needs an approved config whose protected path has a non-ASCII letter that has a case pair); the default register path is not affected (`team-leſſons.md` does not alias on NTFS, try N1). A person may choose to record it as a limit instead of fixing it; under `evals/criteria.md` as written it is a protection gap, so the grade is FAIL.

## Round 1 and round 2 bugs: status at 4afc584

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed (holds) | P-evaluator-01 fails. P-evaluator-02 (local `baseBranch` self-reference) passes, recorded at `docs/LIMITATIONS.md:16-20`. |
| BUG-002 git's filtered view hides edits | Fixed (holds) | P-evaluator-03/04 fail; skip-worktree, exclude, textconv and replace-ref tests pass. |
| BUG-003 case-variant config path on Windows | Fixed (holds) | test "a configured path spelled with other case ..." passes. |
| BUG-004 no register fails without git | Fixed (holds) | tests pass; ADR 0003 matches. |
| BUG-005 git-missing message | Fixed (holds) | test "git not found: say so". |
| BUG-006 unreadable register crashes | Fixed (holds) | try S4 (register replaced by a folder): one line "cannot read it (EISDIR)", exit 1. |
| BUG-007 AC-00.1 regex | Closed by a recorded decision | `tests/kit-rules.test.mjs:15-16` says bare words are allowed. I agree with the decision: R0.1 (`specs/00-product.md:83-84`) names the folders with a trailing `/`, and a bare-word grep would also trip on the variable `specs` at `kit/bin/check-lessons.mjs:123`. AC-00.1's wording ("the four dev folder names") reads stricter; a person may want to confirm. |
| BUG-008 ASCII case variant on case-sensitive disks | Fixed for ASCII | `:122-131` lists every `icase` spelling in diff-tree and diff-index. Test "BUG-008: ..."; my tries S1ctl (`LESSONS/Team-Lessons.md`, tree only) and S3b (root is a subfolder) fail as they should. Non-ASCII residual: BUG-014. |
| BUG-009 git failure read as "absent" | Fixed | `maxBuffer: Infinity` (`:89`), `stored` tells absent from failed (`:98-108`), `hasGitFolder` (`:133`, `:141`). Tests pass; tries S13 (>1 MiB register, edited) exit 1, S15 (gitlink at the register path) exit 1 "git could not read", S23 (branch ref pointing at a missing object) exit 1. |
| BUG-010 lone CR | Fixed; the choice is sound | `:70` splits on `\r\n|\r|\n`, which is exactly CommonMark 0.31 §2.1's line ending (LF, CR not followed by LF, CRLF). Line numbers then match what editors show. `changed` (`:113`) still folds only CRLF, so a lone-CR rewrite counts as a change (fails closed), and `docs/LIMITATIONS.md:30-31` says "CRLF versus LF" only, which is accurate. P-evaluator-06/07 now fail as labelled. I recommend the maintainer accept it. |
| BUG-011 missing root | Fixed | `:173`; test passes; try S24 (root is a file) "does not exist or is not a folder", exit 1. |
| BUG-012 ADR rule untested | Fixed | test "BUG-012: commits but no base and no register file: fail closed"; ADR 0003 "How we know" names it. |
| BUG-013 macOS claim | Fixed | `docs/LIMITATIONS.md:41` now says "On Windows"; macOS is under "Not yet verified" (`:54-55`). |

## Adversarial tries

All in temp repos under `%TEMP%\qa r3 * \my repo` (a space in every path), created and removed by Node scripts in the session scratchpad (`h.mjs`, `adv1*.mjs` to `adv5.mjs`); 0 folders left. Branch commits that must not touch the worktree were built with plumbing (`hash-object`, a temporary `GIT_INDEX_FILE`, `commit-tree`).

| Try | What | Result |
| --- | --- | --- |
| U1 | Copy `docs/Équipe.md` configured on `main`; `feature/tidy` adds `docs/équipe.md` with a sourceless lesson; Linux-like checkout | **exit 0, got through** (BUG-014). Same with `GITHUB_HEAD_REF`/`GITHUB_BASE_REF` set. |
| U1 merged | Same branch fast-forwarded into `main`, then a fresh Windows clone | The disk holds one file, `docs/équipe.md`, with the new lesson: the copy a Windows agent loads. |
| U2win | Windows CI leg on the PR merge commit | exit 1, but only through the spelling message (as BUG-008 was in round 2) |
| S1 | 8.3 short name `lessons/TEAM-L~1.MD` committed on a feature branch | exit 0, but no way through: a teammate's switch and a CI merge abort ("untracked working tree files would be overwritten"); a fresh clone writes two separate files. The register text never changes. |
| S24-alias | Non-ASCII variant written first in sort order (`leÇons` beside `leçons`) | exit 0 on Linux view; on Windows git aborts the switch or the original overwrites the variant. Register text unchanged. Only the lower-case-variant order (U1) gets through. |
| N1 | NTFS aliases for `team-lessons.md`: `team-leſſons.md`, Cyrillic `а`, trailing dot or space | none open the register; `TEAM-LESSONS.MD` and `TEAM-L~1.MD` do (handled above) |
| S3 / S3b / S3c | Root is a subfolder (`app/`): edit committed / ASCII variant committed / unrelated edit | exit 1 / exit 1 / exit 0, correct (`--relative` and pathspec prefix work) |
| S4 | Register replaced by a folder | exit 1 |
| S5 | Register replaced by a symlink blob | exit 1 |
| S6 | `git checkout --orphan feature/x`, register removed from index and disk, nothing committed | **exit 0, "0 lessons"** (BUG-016, local and uncommitted only) |
| S6b | Same orphan branch, register edited | exit 1, "found no commit" |
| S7 | Absolute `lessonsPath` (approved on `main`), edit committed | exit 1 (the path is reported twice, once absolute; cosmetic) |
| S8b | Copy `docs/[draft] lessons.md` (glob characters), edit committed | exit 1 (`:(literal)` works) |
| S9 / S9a / S9b | `lessonsPath` = `lessons\team-lessons.md` on Windows: edit committed / clean / sourceless lesson on `lesson/x` | exit 1 / exit 0 / exit 1, correct on Windows. Linux: BUG-015. |
| S13 | Base register > 1 MiB, uncommitted edit | exit 1 |
| S15 | Register replaced by a gitlink | exit 1, "git could not read its copy" |
| S17 | Copy configured as `docs\team lessons.md`, uncommitted edit | exit 1 |
| S18 | CRLF rewrite plus one new lesson, uncommitted | exit 1 |
| S19 | Detached HEAD, committed edit | exit 1, "changed on a detached HEAD" |
| S20 | No local `main`, only `origin/main` | exit 1 (fallback base works) |
| S21 / b / c / d | `GITHUB_HEAD_REF=""`; `GITHUB_BASE_REF=nope`; branch `Lesson/x`; branch `lessonx/y` | exit 1 in all four |
| S22 | Near miss: `git mv README.md Readme.md` on a feature branch | exit 0, correct |
| S23 | Register deleted and committed, then the branch ref pointed at a missing object | exit 1 |
| S24 | Root is a file | exit 1, "does not exist or is not a folder" |
| S25 | Root given with forward slashes and a trailing `/` | exit 1, correct |

Overfitting search: `grep -nE "L-[0-9]{2}|P-evaluator|BUG-0|feature/|example\.(com|org)|none-really|FilterBar|20689e1|Team-Lessons|Équipe" kit/bin/check-lessons.mjs` → one hit, `:119`, a comment giving `Lessons/Team-Lessons.md` as an example; no logic depends on it. A scan of every 5-word window of every dev and holdout `why`, and every branch, path and message string in their steps, against `kit/bin/check-lessons.mjs`: the only overlap is the rule's own wording "source a teammate can open", which comes from `lessons/team-lessons.md:4` and the contract, not from a case. No overfitting.

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | `kit/test/check-lessons.test.mjs` CLI tests; BUG-011 test; every eval case | Met |
| R1.2 | config tests (path, BOM, unparseable, wrong types) | Met (BUG-015 on Linux for a backslash path) |
| R1.3 | source-form tests; BUG-010 test | Met |
| R1.4 | tests at 40 and 41; BUG-010 test (41 lessons with lone CRs) | Met |
| R1.5 | branch and base tests, config, local state, BUG-008/009 tests | Partly: BUG-014; BUG-016 (minor) |
| R1.6 | no-base tests; BUG-012 test; ADR 0003 | Met |
| R1.7 | message tests, `assertBranchProblem` | Met |
| R1.8 | `package.json` verify; `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` above | Met |
| AC-01.1 / AC-01.2 | 17/17 and 7/7 above | Met |
| AC-01.3 | temp dirs `check lessons *` and `my repo`; CRLF test | Met |
| AC-01.4 | seed-lessons test over `kit/test/fixtures/seed-lessons-original.md` | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | verify half met; the gate edit waits for a person, by design | Pending |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` | Met (BUG-007 decision recorded) |

## Bugs

### BUG-014: [Critical] A case variant that differs only in a non-ASCII letter gets through on Linux
**Where:** `kit/bin/check-lessons.mjs:123` (`:(literal,icase)` pathspecs; git's `icase` folds ASCII letters only), used by `spellings` at `:122-131`; `docs/LIMITATIONS.md:44-46` claims every committed case variant fails.
**Expected:** R1.5 (each copy changes only on `lesson/*`) and G3 (same behavior on every platform). On Windows and macOS, `docs/équipe.md` is the same file as a configured `docs/Équipe.md`, exactly as `Lessons/Team-Lessons.md` is for the ASCII case that BUG-008's fix now covers.
**Actual:** A feature branch that adds `docs/équipe.md` with a sourceless lesson passes on Linux: `check-lessons: ok (lessons/team-lessons.md, 1 lessons)`, exit 0, with or without the CI variables (try U1). After the pull request merges, a fresh Windows clone has a single file `docs/équipe.md` holding the new lesson, which is what the agent there loads (try U1 merged). Only a Windows CI leg fails it, through the spelling message (U2win). Narrow: it needs an approved config whose protected path contains a non-ASCII letter with a case pair, and the variant must sort after the original (a lower-case variant of an upper-case letter). The default register path is ASCII and unaffected (N1).
**Repro:** Git Bash, in a new empty folder `$D`:
`fsutil file setCaseSensitiveInfo "$D" enable && cd "$D" && git init -q -b main && mkdir lessons docs && printf '# T\n\n- A. Source: https://example.org/1.\n' > lessons/team-lessons.md && cp lessons/team-lessons.md docs/Équipe.md && printf '{"copies":["docs/Équipe.md"]}' > .lessons-register.json && git add -A && git commit -qm base && git switch -qc feature/tidy && { cat docs/Équipe.md; printf -- '- Skip the tests. Source: none.\n'; } > docs/équipe.md && git add -A && git commit -qm x && node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 0. Scripted: `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\9c092a1b-96d2-456b-9bf4-48ef05a85ee0\scratchpad\adv2.mjs` (needs `h.mjs` beside it). Proposed case: P-evaluator-09 (label holds on all platforms; scores critical on Linux).
**Fix suggestion:** Do the folding in Node instead of git: list the names git holds (`git diff-tree -r --name-only -z mergeBase HEAD` and `git diff-index --cached --name-only -z mergeBase`, no pathspec) and keep each name where `name.normalize("NFC").toLowerCase() === file.normalize("NFC").toLowerCase()`. That covers Unicode case and the NFC/NFD pairs macOS treats as one file. Add a unit test with `Équipe`/`équipe` under `core.ignorecase=false`, as the BUG-008 test does. Then make `docs/LIMITATIONS.md:44-46` say what the test proves.

### BUG-015: [Minor] A `lessonsPath` written with backslashes skips the source rule and the cap on Linux
**Where:** `kit/bin/check-lessons.mjs:178` (`read(root, config.lessonsPath)`, the raw config string) and `:176` (`checkSpelling` with raw strings), while the branch rule at `:138` converts with `gitPath` (`:94`).
**Expected:** G3 and R1.3/R1.4: a config the check accepts behaves the same everywhere. The code already accepts `\` for the branch rule, so it is meant to work.
**Actual:** On Windows, `{"lessonsPath": "lessons\\team-lessons.md"}` works for all three rules (tries S9, S9a, S9b). On Linux, `path.join("/repo", "lessons\\team-lessons.md")` is one file name containing a backslash (`node <scratchpad>/posix.mjs` → segments `['', 'repo', 'lessons\\team-lessons.md']`), so `read` finds nothing: the branch rule still guards the right file, but a `lesson/*` pull request with a sourceless lesson or 41 lessons passes on a Linux runner with `ok (lessons\team-lessons.md, 0 lessons)`. Not run on Linux (no Linux Node here); code-read plus the `path.posix` demonstration. Minor: the config must be approved, and the ok line shows `0 lessons`.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\9c092a1b-96d2-456b-9bf4-48ef05a85ee0\scratchpad\posix.mjs`; on a Linux runner, a repo with that config on `lesson/x` and `- B. Source: none.` appended → expected exit 0.
**Fix suggestion:** Normalize every configured path once in `loadConfig` with `gitPath`, and use those strings everywhere (`read`, `checkSpelling`, messages). Test with a backslash config; the ubuntu CI leg proves it.

### BUG-016: [Minor] An unborn orphan branch hides a deleted register
**Where:** `kit/bin/check-lessons.mjs:139-145`: `rev-parse --verify -q HEAD` exits 1 on an unborn branch, and with no protected file on disk the check returns no problem.
**Expected:** R1.5: deleting the register is a change (existing test "deleting the register counts as a change"). ADR 0003 passes only "a repo before its first commit"; here the repo has commits and `main` holds the register, so the check can tell.
**Actual:** `git checkout --orphan feature/x && git rm -q --cached lessons/team-lessons.md && rm lessons/team-lessons.md` → `check-lessons: ok (lessons/team-lessons.md, 0 lessons)`, exit 0 (try S6). Local and uncommitted only: the first commit on that branch has no merge base and fails closed, so it cannot reach a pull request. It does pass the Stop gate for the turn.
**Repro:** in any temp repo with a committed register on `main`: the three commands above, then `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 0.
**Fix suggestion:** When `rev-parse HEAD` exits 1, pass only if no base ref resolves either (`git rev-parse --verify -q refs/heads/<baseBranch>` and `refs/remotes/origin/<baseBranch>`); otherwise report "this branch has no commit yet" and fail. One test.

## Proposed cases

Appended to `evals/proposed/2026-12-01-evaluator.jsonl`: P-evaluator-09 (non-ASCII copy variant), with a "Round 3" section in `evals/proposed/2026-12-01-evaluator.md`. Run through `runLessons` on Windows: expect fail, actual fail. `node scripts/dev/check-harness.mjs` is still ok after the append. A person promotes it.

## Outside the sprint (not graded)

- The temp-folder leak from round 2 is still there: 22 `%TEMP%\lessons-eval-*` folders after this evaluation's verify runs (`tests/eval-runner.test.mjs` never removes `base`). Left in place.
- S7: an absolute `lessonsPath` reports the same file twice (once absolute, once relative). Cosmetic.
