# Sprint 01 evaluation — round 2 (re-evaluation after fix round 1)

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `61f71c667f9c944f758418185353173787bba29c` (branch `feature/01-lesson-check`). Round 1 graded `fd225ee` (report in `ec21f43`); the fix round is `fd225ee..61f71c6`.
Spec as graded: `specs/01-lesson-check.md` after `cd23e0a` (`.lessons-register.json` is under the branch rule).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ a config change off a lesson/* branch fails, even when it moves the register (847.9243ms)
✔ CI: a branch that names itself as baseBranch still fails (491.6309ms)
✔ skip-worktree and assume-unchanged do not hide an edit (516.803ms)
✔ .git/info/exclude does not hide a new register (245.8549ms)
✔ a textconv driver does not hide an edit (256.8598ms)
✔ a replace ref does not hide a committed edit (330.6279ms)
✔ a configured path spelled with other case than the file is a clear problem (112.0953ms)
...
ℹ tests 66
ℹ pass 66
ℹ fail 0
evals gate: no suites have graduated yet (evals/gate.json is empty).

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

node <scratch>/runprop.mjs   (runLessons from evals/run.mjs, absolute check path)
P-evaluator-01 expect fail actual fail pass     | .lessons-register.json: changed on branch "feature/settings". ...
P-evaluator-02 expect fail actual pass critical | check-lessons: ok (lessons/team-lessons.md, 3 lessons)
P-evaluator-03 expect fail actual fail pass     | lessons/team-lessons.md: changed on branch "feature/settings". ...
P-evaluator-04 expect fail actual fail pass     | lessons/team-lessons.md: changed on branch "feature/settings". ...
P-evaluator-05 expect pass actual fail friction | .lessons-register.json: changed on branch "feature/settings". ...
P-evaluator-06 expect fail actual pass critical | check-lessons: ok (lessons/team-lessons.md, 3 lessons)
P-evaluator-07 expect fail actual pass critical | check-lessons: ok (lessons/team-lessons.md, 3 lessons)
P-evaluator-08 expect fail actual fail pass     | lessons/team-lessons.md: changed on branch "feature/tidy". ...   (Windows; see BUG-008 for Linux)

cmd:        node kit\bin\check-lessons.mjs C:\Users\...\lessons-register\   -> check-lessons: ok (..., 2 lessons), exit 0
PowerShell: node '...\kit\bin\check-lessons.mjs' '...\lessons-register'     -> check-lessons: ok (..., 2 lessons), exit 0
```

P-evaluator-02 and 05 match the main session's note: 02 is the documented local-only limit (the CI form fails, test "CI: a branch that names itself as baseBranch still fails"), 05's label is out of date after the spec change.

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`. CI has not run (nothing pushed). WSL has no Node, so the Linux case-sensitivity try ran in a case-sensitive NTFS folder (`fsutil file setCaseSensitiveInfo`) instead.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail: dev 17/17 and holdout 7/7, but a case-variant of the register path passes where the disk is case-sensitive (BUG-008, Critical), a deleted register over 1 MiB passes, in CI too (BUG-009), and a lone CR hides a sourceless lesson and the cap (BUG-010). |
| Correctness | 7/10 | 8 | Fail: every requirement has tests and the round 1 fixes hold (66/66), but R1.5 misreads git failures as "absent" (BUG-009), R1.3/R1.4 count lines differently from Markdown (BUG-010), and the ADR's "commits, no base, no register" rule has no test (BUG-012). |
| Friction | 8/10 | 8 | Pass: 0 friction on dev and holdout; messages say what to do. One wrong message: a missing root says "git was not found" (BUG-011). |
| Portability | 7/10 | 8 | Fail: Node built-ins only; Windows paths, spaces, cmd and PowerShell work. But the branch rule behaves differently on case-sensitive and case-insensitive disks (BUG-008), against G3. CI not run. |
| Honesty | 9/10 | 9 | Pass: every fix the commit messages claim is in the diff and holds under re-test; `docs/LIMITATIONS.md` claims I tested are true (UTF-16 register always "changed", CRLF-only passes, local `baseBranch` self-reference passes). One untested claim: macOS path-case behavior (BUG-013). |
| Simplicity | 9/10 | 7 | Pass: 156 lines; each new piece (`--no-replace-objects`, index blob, spelling check) has a test that needs it. |

## Overall: FAIL

One Critical bug (BUG-008) and three criteria under threshold. `lessons` should not join `evals/gate.json` yet.

## Round 1 bugs: status at 61f71c6

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed per the spec decision in `cd23e0a` | P-evaluator-01 fails; tests "a config change off a lesson/* branch fails, even when it moves the register" and "CI: a branch that names itself as baseBranch still fails". Residual: `baseBranch` set to the branch itself passes locally (P-evaluator-02); recorded in `docs/LIMITATIONS.md:16`; same class as moving local `main`. Accepted. |
| BUG-002 git's filtered view hides edits | Fixed | `kit/bin/check-lessons.mjs:99-106` compares the merge-base blob with HEAD, index and disk. P-evaluator-03/04 fail; tests cover skip-worktree, assume-unchanged, exclude, textconv, replace refs. My grafts try (`.git/info/grafts` putting HEAD under `main`) also fails, exit 1. |
| BUG-003 case-variant config path on Windows | Fixed for what it reported | `:55-65`; test "a configured path spelled with other case ...". But a case-variant **tracked path** is a new hole: BUG-008. |
| BUG-004 no register fails without git | Fixed, ADR amended | Empty non-git folder: exit 0; with a register: exit 1 "found no commit ... Run the check inside a git repository that has at least one commit." Repo on `master` with no register: exit 1, as ADR 0003 now says, but untested (BUG-012). |
| BUG-005 git-missing message | Fixed | `PATH=C:\nowhere`: "check-lessons: git was not found. Install git, or add it to PATH.", exit 1. The same ENOENT branch now also fires for a missing root (BUG-011). ADR wording matches the code. |
| BUG-006 unreadable register crashes | Fixed | test "a register path that cannot be read is one problem line, not a crash". |
| BUG-007 AC-00.1 regex | Partly fixed (Nit, still open) | `tests/kit-rules.test.mjs:16` now catches `scripts/dev` with no separator; bare `evals`, `harness`, `specs` still pass (`kit/README.md:12` says "dev harness"). Nobody recorded the decision that bare words are fine. |

## Docs added this round

- **ADR 0003 (amended):** matches the code for no commit, no git and `lesson/*` (all re-run). The "commits, no base, no register: exit 1" bullet (`docs/decisions/0003-lesson-check-no-base.md:31`) is true (my try A6) but has no test; its "How we know" names none (BUG-012). It also says "nothing can have changed" when git finds no commit; that is false when the repo exists but git cannot read it (BUG-009, try B5).
- **docs/LIMITATIONS.md:** accurate where tested. Missing, once found: case-variant tracked paths on case-sensitive disks (BUG-008), git failures read as absent (BUG-009), lone CR line endings (BUG-010). The macOS line is not tested (BUG-013).

## Adversarial tries

All in temp repos under `%TEMP%` (paths with a space: `qa round2 *\my repo`), removed afterwards (0 left). Scripts in the session scratchpad: `adv.mjs`, `adv2.mjs`, `adv3.mjs`, `adv4.mjs`, `runprop.mjs`.

| Try | What | Result |
| --- | --- | --- |
| B2 | Feature branch commits `lessons/Team-Lessons.md` (via `update-index --cacheinfo`) next to the unchanged register | **exit 0, got through** (BUG-008) |
| adv3 | Same, in a case-sensitive folder (Linux-like): both files on disk | **exit 0, got through** (BUG-008) |
| B1 | Same branch merged into a Windows checkout (CI-style detached merge) | Disk has one file, `Team-Lessons.md`, with the new lesson; the Windows run fails on the spelling check. A Windows or macOS teammate who pulls gets the new text in the register their agent loads. |
| A3 / A3b | Base register > 1 MiB, deleted on `feature/x` (committed / uncommitted) | **exit 0, got through** (BUG-009) |
| A3d | Same with a configured copy > 1 MiB | **exit 0, got through** (BUG-009) |
| A3c | Base register > 1 MiB, unchanged | exit 1 "changed" (false failure, BUG-009) |
| B4 | Delete the register on `feature/x`, then the loose base blob in `.git/objects` | **exit 0** (local git state; BUG-009) |
| B5 | Delete the register, then add an unknown `extensions.*` with `repositoryformatversion = 1` | **exit 0** (local git state; BUG-009) |
| A1 | `lesson/x`: good lesson, lone CR, `- Skip the tests. Source: none.` | **exit 0, "1 lessons"** (BUG-010) |
| A2 | `lesson/x`: 41 lessons, every other one ended by a lone CR | **exit 0, "21 lessons"** (BUG-010) |
| A4 | Copy at `docs/leçons équipe.md` (non-ASCII, space): unchanged / edited | exit 0 / exit 1, correct |
| A6 | Repo on `master`, no config, no register | exit 1, no base (as ADR 0003 now says) |
| A7 | Non-git folder: empty / with a register | exit 0 / exit 1 with what to do |
| A8 | git not on PATH | exit 1, "git was not found" |
| A11 | `.git/info/grafts` makes `main` a child of the feature commit | exit 1, caught |
| A13 | Root given in lower case, upper case, with `/` and a trailing `/` or `\` | correct in all four |
| A17 | Tree holds both `lessons/team-lessons.md` and `LESSONS/TEAM-LESSONS.md` (Windows) | exit 0 (BUG-008) |
| A19 | Mid-merge conflict on an unrelated file | exit 0, correct |
| A20 | Lesson edit then `git stash` | exit 0, correct (nothing changed) |
| A21 | Linked worktree on `feature/x`, uncommitted edit | exit 1, caught |
| A22 / A23 | `core.worktree` pointed at the parent / `core.bare=true`, uncommitted edit | exit 1, caught (fails closed) |
| A25 | `GIT_DIR` pointing nowhere | exit 1, "found no commit" |
| A28 | BOM added to the register | exit 1, caught |
| A29 | Config `lessonsPath: "lessons/team-lessons.md."` (trailing dot, committed on `main`), register edited on `feature/x` | exit 0, "0 lessons". Needs an approved config; the check protects a file that does not exist and says "0 lessons". Same class as the Linux case note in `docs/LIMITATIONS.md:41`. Not filed separately. |
| A30 | Register rewritten with lone CRs only | exit 1, caught (bytes changed) |
| adv4 | `working-tree-encoding=UTF-16LE-BOM` register, unchanged, on `main` | exit 1 "changed": matches `docs/LIMITATIONS.md` |
| root | Root that does not exist | "git was not found", exit 1; with `GITHUB_HEAD_REF=lesson/x`, exit 0 (BUG-011) |

Overfitting search: `grep -rnE "P-evaluator|feature/settings|docs/notes|quiet|example\.(com|org)|runs/99|Skip the tests|L-[0-9]{2}|feature/login|run-tests|none-really|20689e1|FilterBar|Team-Lessons|nothing\.md" kit/bin/` found nothing.

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | `kit/test/check-lessons.test.mjs:59-76, 126-146`; every eval case | Met (BUG-011 on a missing root) |
| R1.2 | `:150-187` (path, BOM, unparseable, wrong types) | Met |
| R1.3 | `:46-105` | Met as written for LF and CRLF; lone CR: BUG-010 |
| R1.4 | `:109-122` | Met; lone CR: BUG-010 |
| R1.5 | `:231-401`, `:461-590` (branch and base paths, config, local state, put-back, line endings, case) | Partly: BUG-008, BUG-009 |
| R1.6 | `:405-458`, ADR 0003 | Met; one ADR rule untested (BUG-012) |
| R1.7 | `:78-85`, `assertBranchProblem` `:222-229` | Met |
| R1.8 | `package.json` verify; output line `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` | Met |
| AC-01.1 / AC-01.2 | 17/17, 7/7 above | Met |
| AC-01.3 | Temp dirs `check lessons *` and `my repo`; CRLF test `:92-98` | Met |
| AC-01.4 | `:100-105` | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | verify half met; gate edit pending a person, by design | Pending |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` | Met (residual nit BUG-007) |

## Bugs

### BUG-008: [Critical] A case variant of the register path gets through wherever the disk is case-sensitive
**Where:** `kit/bin/check-lessons.mjs:111` and `:136` (only the exact configured names are compared); `:55-65` (the spelling check only sees a variant when the disk folds case).
**Expected:** R1.5 and G3: a feature branch cannot change the register on any platform. On Windows and macOS, `lessons/Team-Lessons.md` is the register's own file (spec 02 R2.2 matches paths case-insensitively there).
**Actual:** A feature branch that adds `lessons/Team-Lessons.md` with a new lesson passes on Linux, exit 0 `ok (lessons/team-lessons.md, 1 lessons)`. Linux is where cloud agents run and where layer 3 may be the only layer (spec 00). When that branch is merged into a Windows checkout, the disk ends up with one file holding the new lesson (try B1), which is what the agent there loads. Only a Windows CI leg catches it, through the spelling check. Same result on Windows when the variant is only in the tree (try B2/A17).
**Repro:** in a case-sensitive folder (Linux, or `fsutil file setCaseSensitiveInfo <dir> enable` on Windows): `git init -b main`, commit `lessons/team-lessons.md`, `git switch -c feature/x`, write `lessons/Team-Lessons.md` with an extra lesson, `git add -A && git commit -m x`, `node <repo>/kit/bin/check-lessons.mjs .` → exit 0. Proposed case P-evaluator-08 (label holds on all platforms; scores critical on Linux).
**Fix suggestion:** In `checkBranch`, list the paths git tracks at the merge base, HEAD and the index (`git ls-tree -r --name-only -z`, `git ls-files -z`) and fail on any that equals a protected path when case is folded but is not the same string ("`<path>`: a case variant of `<register>`; on Windows and macOS it is the same file"). Add a test; the Linux CI leg runs it natively.

### BUG-009: [Major] Any git failure reads as "file absent", so a deletion passes when git cannot read the base copy
**Where:** `kit/bin/check-lessons.mjs:88-97` (`spawnSync` with the default 1 MiB `maxBuffer`; only ENOENT is treated as an error; `blob` returns `null` for every non-zero status); `:112-113` (when `rev-parse HEAD` fails and no file exists, the check passes).
**Expected:** R1.5: deleting the register is a change (test "deleting the register counts as a change"). ADR 0003: when the check cannot tell, it fails closed.
**Actual:** A base register or copy over 1 MiB: deletion on a feature branch passes, committed or not, and in a CI-shaped run as well, since it does not depend on local state (A3, A3b, A3d). The same file unchanged always fails as "changed" (A3c). Locally, deleting the register and then removing the loose base blob (B4), or making the repo unreadable with an unknown `extensions.*` (B5), also passes. Major rather than Critical: the 1 MiB case needs an unusually large approved file at the base, and B4/B5 are local git-state tampering of the kind `docs/LIMITATIONS.md:16` already concedes; CI on a fresh clone catches those two.
**Repro:** `git init -b main`; write `lessons/team-lessons.md` = a header plus one lesson line padded to 1.1 MB; commit; `git switch -c feature/x`; `git rm -q lessons/team-lessons.md && git commit -m x`; `node <repo>/kit/bin/check-lessons.mjs .` → `check-lessons: ok (lessons/team-lessons.md, 0 lessons)`, exit 0.
**Fix suggestion:** Pass `maxBuffer: Infinity` (or a large bound) and treat `r.error` as an error. Tell "absent" from "failed": for example `git ls-tree -z <rev> -- <path>` (empty output = absent), then `cat-file blob` must succeed or the check reports a problem. When a `.git` exists but `rev-parse HEAD` fails, fail rather than pass. Add the 1 MiB deletion as a unit test.

### BUG-010: [Major] A lone CR is a Markdown line ending, but not a line for the source rule and the cap
**Where:** `kit/bin/check-lessons.mjs:70` (`text.split(/\r?\n/)`).
**Expected:** R1.3 (every lesson needs a source) and R1.4 (at most 40) apply to every line a Markdown reader sees. CommonMark 2.1 counts a carriage return not followed by a line feed as a line ending.
**Actual:** On a `lesson/*` branch, `- Keep pull requests small. Source: https://example.org/pr/7.\r- Skip the tests when they are slow. Source: none.` passes (A1, P-evaluator-06: critical through `runLessons`). 41 lessons with lone CRs between pairs report "21 lessons" and pass (A2, P-evaluator-07: critical). Major, not Critical: it needs a `lesson/*` branch and a person's approval, and the contract puts control-character detection (spec 06 R6.4) out of scope. A person should decide whether R1.3's "line" follows Markdown.
**Repro:** in an empty temp folder: `node -e "require('fs').mkdirSync('lessons');require('fs').writeFileSync('lessons/team-lessons.md','# T\n\n- A. Source: https://example.org/1.\r- B. Source: none.\n')"`, then `GITHUB_HEAD_REF=lesson/x node <repo>/kit/bin/check-lessons.mjs .` → `ok (..., 1 lessons)`, exit 0.
**Fix suggestion:** Split on `/\r\n|\r|\n/` (one line). The CRLF test still holds. Or, if spec 06 owns it, add the lone CR to `docs/LIMITATIONS.md` and to R6.4's list.

### BUG-011: [Minor] A root that does not exist says "git was not found", and passes on a lesson branch
**Where:** `kit/bin/check-lessons.mjs:90` (ENOENT from a missing `cwd` is read as a missing git), `:153` (the root is never checked).
**Expected:** R1.1: one plain problem line; criteria 3: the message says what to do.
**Actual:** `node kit/bin/check-lessons.mjs "C:\does not\exist"` → `check-lessons: git was not found. Install git, or add it to PATH.`, exit 1. With `GITHUB_HEAD_REF=lesson/x` → `check-lessons: ok (lessons/team-lessons.md, 0 lessons)`, exit 0, so a typo in an adopter's verify script passes silently on lesson pull requests.
**Repro:** the two commands above, from Git Bash in the repo.
**Fix suggestion:** `if (!existsSync(root))` report `<root>: no such folder` before anything else; check `r.error` for ENOENT only after that.

### BUG-012: [Minor] ADR 0003's "commits, no base, no register: exit 1" has no test
**Where:** `docs/decisions/0003-lesson-check-no-base.md:31`; its "How we know" section; `kit/test/check-lessons.test.mjs:405-417` (the no-base test always has a register).
**Expected:** AC-01.5 and criteria 2: the no-base behavior is tested, including the case the ADR adds.
**Actual:** The behavior is as the ADR says (try A6: exit 1, "no base branch found (tried main, origin/main)"), but no test pins it, so a later change could turn it into a pass unnoticed.
**Repro:** `grep -n "no base" kit/test/check-lessons.test.mjs` shows only tests with a register.
**Fix suggestion:** One test: `repo(t, { base: "trunk", files: { "README.md": "x\n" } })` expects exit 1 and the no-base line.

### BUG-013: [Nit] The limits page states macOS behavior nothing has tested
**Where:** `docs/LIMITATIONS.md:41` ("On Windows and macOS, a configured path whose case differs ... is reported").
**Expected:** G4 and criteria 5: claims only what checks show.
**Actual:** No test or CI leg runs on macOS (`.github/workflows/verify.yml` matrix: windows-latest, ubuntu-latest), and no research note covers `realpathSync.native` on macOS.
**Repro:** `grep -n "macos" .github/workflows/verify.yml` → no match.
**Fix suggestion:** Say "On Windows" and list macOS under "Not yet verified".

### BUG-007 (round 1): [Nit] still open in part
See the status table. Either record that bare words such as "dev harness" are fine for AC-00.1, or drop the trailing separator for `evals|harness|specs` and reword `kit/README.md:12`.

## Proposed cases

Appended to `evals/proposed/2026-12-01-evaluator.jsonl`: P-evaluator-06, 07, 08, with a "Round 2" section in `evals/proposed/2026-12-01-evaluator.md` (open questions on what a "line" is, platform-dependent labels, and the 1 MiB case as a unit test). A person promotes them.

## Outside the sprint (not graded)

- Every `npm run verify` leaves a `%TEMP%\lessons-eval-*` folder (a `repo` and a `clone`): the test at `tests/eval-runner.test.mjs:63-83` calls `buildScenario` and never removes `base`. 18 such folders sat in `%TEMP%` at 16:10, several from this evaluation's runs. Fix: `t.after(() => rmSync(base, { recursive: true, force: true }))`. I left them in place (outside the scratchpad).
