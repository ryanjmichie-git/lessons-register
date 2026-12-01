# Sprint 01 evaluation — round 4 (re-evaluation after fix round 3, the maintainer's one-time exception)

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `5a3d8a8` (branch `feature/01-lesson-check`). Earlier rounds: round 1 graded `fd225ee` (report in `ec21f43`), round 2 graded `61f71c6` (report in `4a1ad44`), round 3 graded `4afc584` (report in `fdca9d7`). Fix round 3 is `4afc584..5a3d8a8` (`66028a6` code and tests, `5a3d8a8` docs).
Spec as graded: `specs/01-lesson-check.md` after `cd23e0a` (`.lessons-register.json` is under the branch rule).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-014: a variant that differs in a non-ASCII letter's case or in Unicode form fails (958.0332ms)
✔ BUG-015: a lessonsPath written with backslashes names the same register everywhere (33.5215ms)
✔ BUG-016: a branch with no commit yet fails when the base branch exists (149.197ms)
✔ BUG-012: commits but no base and no register file: fail closed (146.4794ms)
...
ℹ tests 75
ℹ pass 75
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
P-evaluator-06 expect fail actual fail pass
P-evaluator-07 expect fail actual fail pass
P-evaluator-08 expect fail actual fail pass
P-evaluator-09 expect fail actual fail pass
```

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`. CI has not run (nothing pushed). WSL `Ubuntu-22.04` still has no Node, so "Linux" below means a case-sensitive NTFS folder (`fsutil file setCaseSensitiveInfo`) with `core.ignorecase=false`. That reproduces git's view of a Linux checkout; it does not reproduce Node's POSIX path functions, so the Linux-only claims in BUG-018 are code-read.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass: dev 17/17, holdout 7/7, critical 0; P-evaluator-08 and 09 fail as labelled; U1 (round 3's bypass) now fails on the Linux view. My 30+ tries found no way through in a configuration the spec defines. The ways through I did find need a kit root that is not the repo root (BUG-017, outside spec 00:77), an approved config with an unusual path (BUG-018), local uncommitted state with no base (BUG-019), or a person's approval on a `lesson/*` pull request (BUG-020). |
| Correctness | 8/10 | 8 | Pass: every requirement has a test and every earlier fix holds (75/75). Four Minor edges are untested (BUG-017 to BUG-020). Each is an input the spec leaves undefined: a subfolder root, an absolute or trailing-slash path, an orphan branch with no base, a UTF-16 register. |
| Friction | 8/10 | 8 | Pass: 0 friction on dev and holdout. The near misses behave: unrelated feature commits, `./` and `..` spellings of `lessonsPath`, and every Windows root spelling. One misleading message: with an absolute or trailing-slash `lessonsPath`, an untouched register is reported as "changed" on every feature branch (BUG-018). |
| Portability | 8/10 | 8 | Pass, with CI not run: Node built-ins only. Roots given with a trailing `\`, `\\?\`, an 8.3 short name, a UNC admin share or forward slashes all behave (T9). The backslash `lessonsPath` fix is right by code-read, but only a Linux CI leg can show it; on Windows its test passes either way. One Linux-only divergence remains, for a trailing-slash config (BUG-018). |
| Honesty | 9/10 | 9 | Pass: the commit messages of `66028a6` and `5a3d8a8` claim only what the diff holds, and the claims hold under re-test. The limits page's new wording on name matching is accurate, and my NTFS enumeration (0 misses) backs it. One claim is too broad: ADR 0003:29-31 says that with no register and no base "nothing can have changed", which T3 shows is false (BUG-019). |
| Simplicity | 9/10 | 7 | Pass: 199 lines. Round 3 removed the `icase` pathspec, and `gitPath` moved to its one caller. Nothing I found can be deleted without failing a test. |

## Overall: PASS

Every criterion meets its threshold and there is no Critical bug. The four new bugs are Minor, and each needs one of three things: a setup the spec does not define, an approved config, or local state that CI never sees (details per bug below). The maintainer should rule on two of them. BUG-017: if a kit root below the repo root is meant to be supported, BUG-017 has the same shape as round 3's BUG-014 and would be Critical. BUG-010: the line-ending decision is still open. `lessons` may join `evals/gate.json` once a person approves.

## All bugs, rounds 1 to 3: status at 5a3d8a8

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed | P-evaluator-01 fails. Residual P-evaluator-02 (local `baseBranch` self-reference) recorded at `docs/LIMITATIONS.md:16-20`; CI-shaped run still fails (test "CI: a branch that names itself as baseBranch still fails"). |
| BUG-002 git's filtered view hides edits | Fixed | P-evaluator-03/04 fail; skip-worktree, exclude, textconv, replace-ref tests pass. |
| BUG-003 case-variant config path on Windows | Fixed | test "a configured path spelled with other case than the file is a clear problem". |
| BUG-004 no register fails without git | Fixed | tests "no register and no git history: nothing to check" (`kit/test/check-lessons.test.mjs:134`), "a repo with no commit and no register" (`:443`). |
| BUG-005 git-missing message | Fixed | test "git not found: say so". |
| BUG-006 unreadable register crashes | Fixed | T11 `{"lessonsPath":"."}` → one line `.: cannot read it (EISDIR).`, exit 1. |
| BUG-007 AC-00.1 regex | Closed by recorded decision | `tests/kit-rules.test.mjs:15-16`. |
| BUG-008 ASCII case variant on case-sensitive disks | Fixed | P-evaluator-08 fails; T7 (`Lessons/team-lessons.md`, Linux view) exit 1; T5 (`.LESSONS-REGISTER.JSON`, Linux view) exit 1. |
| BUG-009 git failure read as "absent" | Fixed | BUG-009 tests pass; `:92` `maxBuffer: Infinity`, `:99-109` `stored`. |
| BUG-010 lone CR | Fixed; maintainer has not ruled | `:73` splits on `\r\n|\r|\n` (CommonMark line endings). P-evaluator-06/07 fail as labelled. Still needs the maintainer's ruling. |
| BUG-011 missing root | Fixed | BUG-011 test; T9 malformed root → "does not exist or is not a folder", exit 1. |
| BUG-012 ADR rule untested | Fixed | BUG-012 test. |
| BUG-013 macOS claim | Fixed | `docs/LIMITATIONS.md:56-57` lists macOS under "Not yet verified". |
| BUG-014 non-ASCII case variant on Linux | Fixed | `:124` `fold` (NFC, then upper, then lower) over every changed name from `diff-tree`/`diff-index` without a pathspec (`:126-136`). U1 now exit 1 on the Linux view, with and without CI env; P-evaluator-09 fails; BUG-014 test covers `équipe` and NFD `É`. Enumeration of every BMP code point in a case-insensitive NTFS folder: 973 colliding names, **0** where `fold` differs (`ntfs.mjs`). `docs/LIMITATIONS.md:44-48` says rare letters are untested; that is honest, and macOS stays unverified. |
| BUG-015 backslash `lessonsPath` on Linux | Fixed for backslashes; incomplete for other path shapes | `:55` normalizes `lessonsPath` and `copies` once. T6c-e (`.\lessons\team-lessons.md`): unrelated commit passes, edit fails, sourceless lesson on `lesson/x` fails. The BUG-015 test passes on Windows with or without the fix; only the ubuntu CI leg proves it. Absolute and trailing-slash paths: BUG-018. |
| BUG-016 unborn orphan branch hides a deletion | Fixed when the base exists; residual when no base resolves | BUG-016 test; residual T3 → BUG-019. |

## Adversarial tries

All in temp repos under `%TEMP%\qa r4 * \my repo` (a space in every path), made and removed by Node scripts in the session scratchpad (`h4.mjs`, `r4u1.mjs`, `r4a.mjs`, `r4b.mjs`, `r4c.mjs`, `ntfs.mjs`). 0 folders left. Branch commits that must not touch the worktree were built with plumbing (`hash-object`, a temporary `GIT_INDEX_FILE`, `commit-tree`).

| Try | What | Result |
| --- | --- | --- |
| U1 / U1ci | Round 3's bypass: copy `docs/Équipe.md`, feature branch adds `docs/équipe.md`, Linux view | exit 1, `docs/équipe.md: changed on branch "feature/tidy"`, both with and without CI env. Fixed. |
| NTFS | Every BMP code point `c`: create `f<c>` with `wx` in one case-insensitive folder; for each EEXIST, compare `fold` of the two names | 973 collisions, 0 that `fold` misses. `fold` is at least as wide as NTFS. |
| T1 / T1ci | Kit root is the subfolder `Web/` (register `Web/lessons/team-lessons.md`); feature branch adds `web/lessons/team-lessons.md` with a sourceless lesson; Linux view, root `Web` | **exit 0**, `ok (lessons/team-lessons.md, 1 lessons)` (BUG-017) |
| T1 merged | Same branch merged; fresh Windows clone | git warns "paths have collided"; `Web/lessons/team-lessons.md` on disk holds the new lesson |
| T1w | Fresh Windows clone of the feature branch, root `Web` (what a Windows CI leg sees) | exit 1 (source rule and branch rule) |
| T2a / T2b | Absolute `lessonsPath` approved on `main`: `main` untouched / unrelated feature commit | **exit 1, "changed"** on both, though nothing changed (BUG-018, friction) |
| T2c | Same config, `lesson/x` adds a sourceless lesson | **exit 0**, `ok (C:/.../lessons/team-lessons.md, 0 lessons)` (BUG-018) |
| T12a / T12b | `lessonsPath` `lessons/team-lessons.md/` on Windows: unrelated commit / edit committed | exit 1 on both (fails closed; "changed" is wrong on T12a). Linux: BUG-018 (code-read). |
| T3 | Repo on `master` with commits, no config; `git checkout --orphan feature/x`, register removed from index and disk | **exit 0**, `ok (..., 0 lessons)` (BUG-019) |
| T3b | Same repo, ordinary branch with the deletion committed | exit 1, "no base branch found (tried main, origin/main)" |
| T4 | UTF-16LE register (with BOM) holding a sourceless lesson, `GITHUB_HEAD_REF=lesson/x` | **exit 0**, `ok (..., 0 lessons)` (BUG-020) |
| T5 | `.LESSONS-REGISTER.JSON` added on a feature branch, Linux view | exit 1 |
| T6a-b | `lessonsPath` `./lessons//team-lessons.md` and `lessons/./x/../team-lessons.md`: unrelated commit / edit | exit 0 / exit 1, correct |
| T6c-e | `lessonsPath` `.\lessons\team-lessons.md`: unrelated / edit / sourceless lesson on `lesson/x` | exit 0 / exit 1 / exit 1 (`:5` reported), correct |
| T7 | `Lessons/team-lessons.md` (directory case only) added, Linux view | exit 1 |
| T9 / T9p / T9s | Root as trailing `\`, `\\?\C:\...`, `\\localhost\C$\...`, forward slashes, 8.3 short name: committed edit / untouched branch | exit 1 / exit 0 for every form |
| T10a | Detached HEAD at a commit with the edit | exit 1, "changed on a detached HEAD" |
| T10b | CRLF register with a sourceless lesson on `lesson/x` | exit 1, `:4` reported |
| T11 | Configs `{"copies":"x"}`, `[]`, `{`, `{"copies":[""]}`, `{"lessonsPath":"."}` | exit 1, one clear line each |

Overfitting search: `grep -nE "L-[0-9]{2}|P-evaluator|BUG-0|feature/|example\.(com|org)|none-really|FilterBar|20689e1|Team-Lessons|Équipe|quipe|tidy" kit/bin/check-lessons.mjs` → one hit, `:120`, a comment that gives `Lessons/Team-Lessons.md` as an example; no logic depends on it. I scanned every 5-word window of each dev case's `why`, path, branch, message and text against the check. Two hits, L-09 and L-10, both on "source a teammate can open", the rule's own wording (`lessons/team-lessons.md:4`). The holdout half of this scan was refused by the session's permission layer, so for holdout only the grep above applies. No overfitting found.

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | CLI tests in `kit/test/check-lessons.test.mjs`; BUG-011 test; every eval case | Met |
| R1.2 | config tests (path, BOM, unparseable, wrong types); BUG-015 test | Met (BUG-018 for absolute and trailing-slash paths) |
| R1.3 | source-form tests; BUG-010 test; CRLF test | Met (BUG-020 for UTF-16) |
| R1.4 | tests at 40 and 41; BUG-010 test | Met |
| R1.5 | branch and base tests, config, local state, BUG-008/009/014/016 tests | Met (BUG-017 outside spec; BUG-019 local only) |
| R1.6 | no-base tests; BUG-012 and BUG-016 tests; ADR 0003 | Met (ADR wording, BUG-019) |
| R1.7 | message tests, `assertBranchProblem` | Met |
| R1.8 | `package.json:11`; `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` above | Met |
| AC-01.1 / AC-01.2 | 17/17 and 7/7 above | Met |
| AC-01.3 | temp dirs with spaces; CRLF test | Met |
| AC-01.4 | seed-lessons test over `kit/test/fixtures/seed-lessons-original.md` | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | verify half met; `evals/gate.json` is `[]`, waiting for a person by design | Pending |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` | Met |

## Bugs

### BUG-017: [Minor] With a kit root below the repo root, a case variant of the root folder gets through on Linux
**Kind:** any branch can trigger it, with no config and no approval, but only in a repo that runs the check with a root below the git top level whose name has a capital letter. Spec 00:77 puts the config "at the adopter's repo root", so that setup is outside the spec. The code half-supports it: `--relative` at `:128-129` exists for it, but no test or doc covers it.
**Where:** `kit/bin/check-lessons.mjs:128-129` (`--relative` drops every name outside the root folder), `:133-134`.
**Expected:** R1.5 and G3. A branch that changes the register file that a Windows or macOS checkout loads fails on every platform.
**Actual:** Root `Web/`, register `Web/lessons/team-lessons.md`. A feature branch adds `web/lessons/team-lessons.md` with a sourceless lesson. On the Linux view the check prints `ok (lessons/team-lessons.md, 1 lessons)` and exits 0, with or without `GITHUB_HEAD_REF`/`GITHUB_BASE_REF` (T1, T1ci). After the merge, a fresh Windows clone warns of colliding paths, and `Web/lessons/team-lessons.md` on disk holds the new lesson (T1 merged). A Windows CI leg catches it (T1w, exit 1), as the spec 06 matrix would.
**Repro:** Git Bash, in a new empty folder `$D`: `fsutil file setCaseSensitiveInfo "$D" enable && cd "$D" && git init -q -b main && git config core.ignorecase false && mkdir -p Web/lessons web/lessons && printf '# T\n\n- A. Source: https://example.org/1.\n' > Web/lessons/team-lessons.md && git add -A && git commit -qm base && git switch -qc feature/tidy && { cat Web/lessons/team-lessons.md; printf -- '- Skip the tests. Source: none.\n'; } > web/lessons/team-lessons.md && git add -A && git commit -qm x && node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs Web` → exit 0. Scripted: `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\9c092a1b-96d2-456b-9bf4-48ef05a85ee0\scratchpad\r4a.mjs` (T1). Not proposed as a JSONL case: the runner always passes the scenario repo as the root.
**Fix suggestion:** The maintainer decides whether a kit root below the top level is supported. If it is not, fail with one line when `git rev-parse --show-prefix` is not empty ("run the check at the repository root"), and drop `--relative`. If it is, drop `--relative`, prefix the configured names with the root's path from the top level, and fold the full names. Add a test either way, and a line in `docs/LIMITATIONS.md`. If it is supported, this bug is Critical.

### BUG-018: [Minor] An absolute or trailing-slash `lessonsPath` names no file: it always fails off `lesson/*` and skips the source rule on it
**Kind:** needs a config with an unusual path, approved by a person on a `lesson/*` pull request. The ok line shows `0 lessons`.
**Where:** `kit/bin/check-lessons.mjs:21` and `:55` (`gitPath` keeps an absolute path absolute and keeps a trailing `/`); `:24` (`join(root, absolute)` puts the root twice); `:101` (a `:(literal)` pathspec with a trailing `/` matches only directories).
**Expected:** R1.2 and R1.3. A path the config accepts names the register, or the config is rejected with a clear line, the way `{"lessonsPath":"."}` already fails with one.
**Actual:** On Windows, with an absolute `lessonsPath`, an untouched register reads as "changed" on `main` and on every feature branch (T2a, T2b, exit 1, a misleading message). On `lesson/x`, a sourceless lesson passes with `ok (C:/.../lessons/team-lessons.md, 0 lessons)` (T2c, exit 0). A trailing slash on Windows fails closed on every branch (T12a, T12b). On Linux (code-read, not run), `existsSync("lessons/team-lessons.md/")` is false (ENOTDIR) and git's pathspec does not match the file. All four versions are then null, so a feature-branch edit of the register passes the branch rule, and the source rule and the cap are skipped.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\9c092a1b-96d2-456b-9bf4-48ef05a85ee0\scratchpad\r4a.mjs` (T2a-c) and `...\r4c.mjs` (T12a-b). By hand: commit `{"lessonsPath":"<absolute path to the register>"}` on `main`, `git switch -c lesson/x`, append `- B. Source: none.`, commit, `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 0, `0 lessons`.
**Fix suggestion:** In `loadConfig`, reject any path that is absolute, starts with `../` after `normalize`, or ends with a separator. Use the same one line as the wrong-type error. Add one test.

### BUG-019: [Minor] An orphan branch with no commit passes a deleted register when no base ref resolves
**Kind:** local and uncommitted only, in a repo whose base is not found (no `main`, no `baseBranch`). In that repo, every ordinary run already fails closed. CI never sees it: the orphan branch's first commit has no merge base and fails.
**Where:** `kit/bin/check-lessons.mjs:155-156`; `docs/decisions/0003-lesson-check-no-base.md:29-31` ("nothing can have changed, so the check passes"), which also conflicts with `:33` ("A repo with commits, no base and no register file: still exit 1").
**Expected:** ADR 0003:33. In a repo with commits, no base found and no register present, exit 1.
**Actual:** Repo on `master` with a committed register and no config. `git checkout --orphan feature/x && git rm -q --cached lessons/team-lessons.md && rm lessons/team-lessons.md` → `ok (lessons/team-lessons.md, 0 lessons)`, exit 0 (T3). The same deletion committed on an ordinary branch fails with "no base branch found" (T3b).
**Repro:** in a temp repo made with `git init -b master`, the commands above, then `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 0. Scripted: `r4a.mjs` (T3).
**Fix suggestion:** When `rev-parse HEAD` exits 1, pass only when the repo has no commit at all (`git rev-list -n 1 --all` prints nothing); otherwise use the "no commit at HEAD" line. Fix ADR 0003:29-31 to match. One test.

### BUG-020: [Minor] A UTF-16 register skips the source rule and the cap
**Kind:** needs a `lesson/*` branch and a person's approval of the pull request. Off `lesson/*`, the branch rule still fails it. The ok line shows `0 lessons` for a register that holds lessons.
**Where:** `kit/bin/check-lessons.mjs:187` (read as UTF-8) and `:73-74` (`- ` never starts a line once every character is followed by a NUL byte).
**Expected:** R1.3 and R1.4 apply to the lessons a reader sees in the file. The check either reads the file as a reader would or says it cannot.
**Actual:** UTF-16LE with a BOM, holding one sourced lesson and `- Skip the tests when they are slow. Source: none.`, with `GITHUB_HEAD_REF=lesson/x` → `check-lessons: ok (lessons/team-lessons.md, 0 lessons)`, exit 0 (T4). `docs/LIMITATIONS.md:38-40` covers UTF-16 only for change detection.
**Repro:** in an empty temp folder: `node -e "require('fs').mkdirSync('lessons');require('fs').writeFileSync('lessons/team-lessons.md',Buffer.from('\ufeff# T\n\n- A. Source: https://example.org/1.\n- B. Source: none.\n','utf16le'))"`, then `GITHUB_HEAD_REF=lesson/x node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 0.
**Fix suggestion:** If the register text contains a NUL character or U+FFFD after decoding, report one line: `<path>: not UTF-8 text; save it as UTF-8`. One test. Or record it in `docs/LIMITATIONS.md` if spec 06 should own encodings.

## Proposed cases

None this round. No try got through in a setup the spec defines. BUG-017 cannot be expressed as a JSONL case, because the runner passes the scenario repo as the root. Earlier proposals stand: P-evaluator-01 to 09 in `evals/proposed/2026-12-01-evaluator.jsonl`. P-evaluator-05's label has been out of date since `cd23e0a`, and P-evaluator-02 is a recorded local-only limit.

## Outside the sprint (not graded)

- The temp-folder leak from rounds 2 and 3 is still there: 26 `%TEMP%\lessons-eval-*` folders after this evaluation's verify runs. `tests/eval-runner.test.mjs` never removes `base`. Left in place.
- `fold` is wider than NTFS (for example `ß` folds to `ss`), so a branch that adds `lessons/team-leßons.md` is reported as a change to the register. That fails closed and no real file name is likely to hit it.
