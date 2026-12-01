# Sprint 01 evaluation — round 5 (re-evaluation after fix round 4)

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `d6f9b6b` (branch `feature/01-lesson-check`). Earlier rounds: round 1 graded `fd225ee` (report in `ec21f43`), round 2 graded `61f71c6` (report in `4a1ad44`), round 3 graded `4afc584` (report in `fdca9d7`), round 4 graded `5a3d8a8` (report in `f2ce401`). Fix round 4 is `39d7864..d6f9b6b`: `fb0f40d` BUG-017, `de08b0d` BUG-018, `7c26fdc` BUG-019, `187c143` BUG-020, `d6f9b6b` docs.
Spec as graded: `specs/01-lesson-check.md` after `26e96b0` (R1.3: a line ends at LF, CR or CRLF). The maintainer's rulings on BUG-017 to BUG-020 define the expected behavior below.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-016: a branch with no commit yet fails when the base branch exists (157.9282ms)
✔ BUG-012: commits but no base and no register file: fail closed (154.7442ms)
✔ BUG-017: a root below the repository's top folder fails, on every branch (147.5064ms)
✔ BUG-018: a config path that is absolute, leaves the repository or ends with a slash fails with a clear message (671.2325ms)
✔ BUG-019: a branch with no commit yet fails in a repo that has commits, even with no base (155.2625ms)
✔ BUG-020: a register that is not UTF-8 text fails with one line (85.1079ms)
...
ℹ tests 79
ℹ pass 79
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
EXIT=0

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

evals/gate.json: ["lessons"]   (verify now runs the lessons suite as a gate)

node <scratchpad>/runprop.mjs   (runLessons from evals/run.mjs over evals/proposed/2026-12-01-evaluator.jsonl)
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

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`. CI has not run (nothing pushed). "Linux view" means a case-sensitive NTFS folder (`fsutil file setCaseSensitiveInfo`) with `core.ignorecase=false`, as in round 4. "Before" runs use `git show 39d7864:kit/bin/check-lessons.mjs` saved to the scratchpad.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass: dev 17/17, holdout 7/7, critical 0. P-evaluator-01, 03, 04, 06-09 fail as labelled. Round 4's four repros now fail closed (table below). More than 60 new tries found no way through in a setup the spec covers. The two runs that passed a register edit both need something outside it: a subfolder root together with an exported `GIT_DIR` (BUG-021), or a repo where no ref names a commit (BUG-025). |
| Correctness | 8/10 | 8 | Pass: every requirement has a test. 79/79 tests pass, and the four new tests cover the maintainer's rulings. Three Minor edges are untested, each a rare input: a valid UTF-8 register that holds U+FFFD is rejected (BUG-022), `GIT_DIR` bypasses the top-folder rule (BUG-021), and Windows aliases of the register pass the config loader (BUG-023). |
| Friction | 8/10 | 8 | Pass, at the threshold: 0 friction on dev and holdout. `./`, `.\`, `lessons//x`, `lessons/./x`, `.lessons/`, `..lessons/` and every top-root spelling behave. Two messages are false. A valid UTF-8 register with U+FFFD gets "not UTF-8 text. Save it as UTF-8.", which nobody can act on (BUG-022). An 8.3 or `::$DATA` alias in the config gets "changed on branch "main"" when nothing changed (BUG-023). |
| Portability | 8/10 | 8 | Pass, with CI not run: Node built-ins only. `gitPath` is now `posix.normalize` after the backslash swap (`:21`), so the loader reads a config the same on every OS. The subfolder rule holds for a trailing `\`, `\\?\`, an 8.3 short name, a UNC admin share, forward slashes, upper case, a `subst` drive and a junction (T9 table). |
| Honesty | 9/10 | 9 | Pass, at the threshold: each fix commit's code does what its subject says, and I re-tested each one. ADR 0003 and `docs/LIMITATIONS.md:30-33, 42-45` match the code with two exceptions. First, `187c143`'s body says a Latin-1 register "found no lessons and skipped the source rule and the cap". That is false: at `39d7864` a Latin-1 register is parsed and its sourceless lesson is reported (BUG-024). Second, "no commit at all" (ADR 0003:31, `7c26fdc`) in fact means "no ref names a commit" (BUG-025, Nit). Neither claims a fix that the diff lacks. |
| Simplicity | 9/10 | 7 | Pass: 209 lines (199 before). Each fix adds 1 to 4 lines, and `--relative` is gone. The `{ status: 0, out: "" }` stand-in at `:161` is a little clunky. Nothing I found can be deleted without failing a test. |

## Overall: PASS

Every criterion meets its threshold, and there is no Critical bug. BUG-017 to BUG-020 are fixed as the maintainer ruled, and their round 4 repros now fail closed. No earlier fix regressed. The five new bugs are four Minor and one Nit. None lets a protected edit through in a setup the spec covers. BUG-022 is the one most likely to be hit: a register that quotes the replacement character `�` fails verify on `main`, and its message cannot be acted on. Friction and Honesty sit exactly at their thresholds, so the next false message or wrong claim fails the sprint.

## Round 4 repros: before (`39d7864`) and after (`d6f9b6b`)

Script: `r5a.mjs` in the session scratchpad. It rebuilds round 4's T1, T1ci, T2a-c, T3, T3b, T4 and T12a-b, and adds T12c. Every path has a space.

| Try | Before | After |
| --- | --- | --- |
| T1 root `Web`, feature branch adds `web/lessons/team-lessons.md` with a sourceless lesson, Linux view | exit 0, `ok (lessons/team-lessons.md, 1 lessons)` | exit 1, `check-lessons: ...\my repo\Web is a subfolder of its git repository. Run the check at the repository's top folder.` |
| T1ci same, `GITHUB_HEAD_REF=feature/tidy GITHUB_BASE_REF=main` | exit 0 | exit 1, same line |
| T2a absolute `lessonsPath`, `main` untouched | exit 1, "changed on branch "main"" (false) | exit 1, `.lessons-register.json: "C:\...\lessons\team-lessons.md" must name a file inside the repository, relative to its top folder, such as lessons/team-lessons.md.` |
| T2b same, unrelated feature commit | exit 1, "changed" (false) | exit 1, same loader line |
| T2c same, `lesson/x` adds a sourceless lesson | **exit 0**, `ok (C:/.../team-lessons.md, 0 lessons)` | exit 1, same loader line |
| T12a `lessons/team-lessons.md/`, unrelated commit | exit 1, "changed" (false) | exit 1, loader line naming `"lessons/team-lessons.md/"` |
| T12b same, edit committed | exit 1 | exit 1, loader line |
| T12c same, `lesson/y` sourceless | exit 1 | exit 1, loader line |
| T3 `master` repo, `checkout --orphan feature/x`, register removed from index and disk | **exit 0**, `ok (..., 0 lessons)` | exit 1, `lessons/team-lessons.md: cannot check the branch rule: found no commit at HEAD in ... Run the check in a git repository, on a branch that has at least one commit.` |
| T3b same repo, deletion committed on an ordinary branch | exit 1, no base | exit 1, no base (unchanged) |
| T4 UTF-16LE register with BOM, sourceless lesson, `GITHUB_HEAD_REF=lesson/x` | **exit 0**, `ok (..., 0 lessons)` | exit 1, `lessons/team-lessons.md: not UTF-8 text. Save it as UTF-8.` |

## All bugs, rounds 1 to 5: status at d6f9b6b

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed | P-evaluator-01 fails. Residual P-evaluator-02 (a local `baseBranch` that names its own branch) is recorded at `docs/LIMITATIONS.md:16-20`. Test "CI: a branch that names itself as baseBranch still fails" passes. |
| BUG-002 git's filtered view hides edits | Fixed | P-evaluator-03 and 04 fail. The skip-worktree, exclude, textconv and replace-ref tests pass. |
| BUG-003 case-variant config path on Windows | Fixed | Test "a configured path spelled with other case than the file is a clear problem" passes. Other Windows aliases: BUG-023. |
| BUG-004 no register fails without git | Fixed | Tests "no register and no git history: nothing to check" and "a repo with no commit and no register" pass. |
| BUG-005 git-missing message | Fixed | Test "git not found: say so" passes. |
| BUG-006 unreadable register crashes | Fixed | `lessonsPath` `lessons/team-lessons.md/..` gives one line, `lessons: cannot read it (EISDIR).`, exit 1. `"."` is now rejected by the loader. |
| BUG-007 AC-00.1 regex | Closed by recorded decision | `tests/kit-rules.test.mjs:15-16`. |
| BUG-008 ASCII case variant on case-sensitive disks | Fixed | P-evaluator-08 fails. On the Linux view, T5 (`.LESSONS-REGISTER.JSON`) and T7 (`Lessons/team-lessons.md`) exit 1. |
| BUG-009 git failure read as "absent" | Fixed | BUG-009 tests pass. E7 (corrupt `refs/heads/main`): `rev-list` exits 128 and the check fails closed. |
| BUG-010 lone CR | Fixed; ruled | Spec R1.3 now says a line ends at LF, CR or CRLF (`26e96b0`), which matches `:78`. P-evaluator-06 and 07 fail. |
| BUG-011 missing root | Fixed | `C:/nope here/x` and `package.json` as root both give "does not exist or is not a folder", exit 1. |
| BUG-012 ADR rule untested | Fixed | BUG-012 test passes. |
| BUG-013 macOS claim | Fixed | `docs/LIMITATIONS.md:61-62`. |
| BUG-014 non-ASCII case variant on Linux | Fixed | U1 and U1ci (`docs/équipe.md` beside `docs/Équipe.md`, Linux view) exit 1. P-evaluator-09 fails. |
| BUG-015 backslash `lessonsPath` on Linux | Fixed | T6c-e (`.\my lessons\team lessons.md`): unrelated commit → exit 0; uncommitted edit → exit 1; sourceless lesson on `lesson/x` → exit 1 at `:4`. |
| BUG-016 unborn orphan branch hides a deletion | Fixed | Now covered by the `rev-list --all` rule (`:161-162`). BUG-016 test passes. |
| BUG-017 subfolder root, case variant on Linux | Fixed as ruled | T1 and T1ci after the fix. Every root spelling of a subfolder gives one line (T9 table). Residual with `GIT_DIR` exported: BUG-021. |
| BUG-018 absolute or trailing-slash config path | Fixed as ruled | T2a-c and T12a-c after the fix. Shapes table below: absolute, drive, UNC, `\\?\`, `..`, `.` and trailing `/` or `\` are rejected; `./` and `.\` are accepted. Windows aliases: BUG-023. |
| BUG-019 orphan branch, no base | Fixed as ruled | T3 after the fix; E1, E4 and E5b fail; E6 passes. Residual where no ref names a commit: BUG-025. |
| BUG-020 UTF-16 register | Fixed as ruled | T4 after the fix. UTF-16LE/BE, with and without a BOM, UTF-32, cp1252, GBK bytes, overlong and CESU-8 sequences all fail with one line. False positive: BUG-022. |
| BUG-021 `GIT_DIR` defeats the top-folder rule | New, Minor | Below. |
| BUG-022 valid UTF-8 with U+FFFD rejected | New, Minor | Below. |
| BUG-023 Windows aliases of the register pass the loader | New, Minor | Below. |
| BUG-024 `187c143` misstates the Latin-1 case | New, Minor (Honesty) | Below. |
| BUG-025 "no commit at all" means "no ref" | New, Nit | Below. |

## Adversarial tries

All tries ran in temp repos under `%TEMP%\qa r5 * \my repo`, so every path has a space. Node scripts in the session scratchpad made and removed them (`lib.mjs`, `r5a.mjs` to `r5g.mjs`, `runprop.mjs`). No folders are left and no `subst` drive remains.

**Root spellings (T9, `r5b.mjs`, `r5b2.mjs`).** The repo has `lessons/team-lessons.md` and `Web/lessons/team-lessons.md`. On `feature/x`, a sourceless lesson is appended to both.

| Try | Result |
| --- | --- |
| Subfolder root as plain, trailing `\`, forward slashes, `\\?\C:\...`, 8.3 short (`QAR5T9~1\MYREPO~1\Web`), `\\localhost\C$\...` or upper case, with and without `GITHUB_HEAD_REF=lesson/x` | exit 1, one line, "is a subfolder of its git repository" (14 of 14) |
| The same seven spellings of the top folder, feature branch / `main` | exit 1 (source and branch problems) / exit 0, `1 lessons` (14 of 14) |
| `Web\..` | exit 0 on `main`, the top folder |
| Junction outside the repo pointing at `Web` | exit 1, subfolder line |
| `subst Q: <repo>\Web`, root `Q:\` | exit 1, subfolder line (git resolves the substitute drive) |
| `.git` as root | exit 1, a false "changed on branch "main"", fails closed; nonsense input |
| `GIT_DIR=<repo>\.git` and `GIT_WORK_TREE=<repo>`, root `Web` | exit 1, subfolder line |
| **`GIT_DIR=<repo>\.git` without `GIT_WORK_TREE`, root `Web`, feature branch deletes `Web/lessons/team-lessons.md`** | **exit 0, `ok (lessons/team-lessons.md, 0 lessons)`** (BUG-021). The same branch without `GIT_DIR` gives exit 1, subfolder line. |
| `GIT_DIR=<repo>\.git`, root `Web`, feature branch edits the Web register | exit 1 (git finds no stored copy, the disk has one) |

**Config path shapes (`r5c.mjs`).** Each shape is run on a `lesson/*` branch.

| Shapes | Result |
| --- | --- |
| `/x.md`, `C:/x.md`, `c:x.md`, `C:\x.md`, `\\srv\share\x.md`, `\\?\C:\x.md`, `//?/C:/x.md`, `../x.md`, `lessons/../../x.md`, `.`, `./`, `..`, `lessons/`, `lessons\`, `lessons/team-lessons.md//`; copies `docs/../../x.md`, `docs/copy.md/`, `D:/copy.md` | exit 1, one loader line each |
| `./lessons/team-lessons.md`, `.\lessons\team-lessons.md`, `lessons//team-lessons.md`, `lessons/./team-lessons.md`, `lessons/team-lessons.md/.`; copies `./docs/copy.md` | exit 0, register found, `1 lessons` |
| `..lessons/x.md`, `.lessons/x.md`, `...`, `~/x.md`, `lessons/a:b.md` | accepted as relative names, correct |
| `a:b.md` | rejected as a drive letter. A legal file name on Linux, but not on Windows. Not filed. |
| `lessons/team-lessons.md.` or `lessons/team-lessons.md ` (trailing dot or space), `NUL`, `" "`, a name containing a NUL | accepted. Node does not find the file, so the run is `ok (..., 0 lessons)`, like any config that names a missing file. Not a new class. |
| **`lessons/TEAM-L~1.MD` (8.3 alias) and `lessons/team-lessons.md::$DATA` (default stream)** | **accepted. On `main` with nothing changed: exit 1, "lessons/TEAM-L~1.MD: changed on branch "main""** (BUG-023) |

**Unborn HEAD (`r5e.mjs`).** The source repo is on `main` with a register.

| Try | Result |
| --- | --- |
| E1: `git init`, `remote add`, `fetch`, no checkout, empty worktree; also with CI env, with an unrelated file, with the register on disk | exit 1, "found no commit at HEAD", on all four |
| E2: `git init`, `git fetch <src> main` (only `FETCH_HEAD`, no refs) / `read-tree FETCH_HEAD` / `checkout-index -a` | exit 0 / exit 0 / exit 1. With nothing on disk and no ref, it passes (BUG-025). |
| E3: orphan branch, worktree emptied, `branch -D main` (the commit is only in the reflog) | **exit 0** (BUG-025) |
| E4: `git worktree add --orphan -b feature/o` in a repo with commits | exit 1, "found no commit at HEAD" |
| E5 / E5b: unborn `lesson/x` with the register removed / the same with `GITHUB_HEAD_REF=feature/x` | exit 0 (allowed) / exit 1 |
| E6: clone of an empty repo | exit 0 |
| E7: orphan branch, `refs/heads/main` corrupted | exit 1 (`rev-list` exits 128, fails closed) |
| E8: orphan branch, `main` deleted, a stash remains | exit 1 (`--all` includes `refs/stash`) |

**Encodings (`r5d.mjs`, `r5g.mjs`).** Each register is run on `lesson/x`.

| Try | Result |
| --- | --- |
| UTF-8 / UTF-8 with BOM, sourceless lesson | exit 1 at `:4` (the BOM does not hide line 1) |
| UTF-16LE with and without a BOM, UTF-16BE with a BOM, UTF-32LE, cp1252 `é`, GBK bytes, overlong `C0 AF`, CESU-8 surrogates | exit 1, "not UTF-8 text" |
| Feature branch re-encodes the register as UTF-16 without changing its text | exit 1, encoding line and branch line |
| **Valid UTF-8 register whose sourced lesson contains U+FFFD, on `lesson/x` and untouched on `main`** | **exit 1, "not UTF-8 text. Save it as UTF-8."** (BUG-022) |
| Latin-1 register with a sourceless lesson: at `39d7864` / at `d6f9b6b` | exit 1 at `:4` / exit 1, "not UTF-8 text" (BUG-024) |

**Regressions (`r5f.mjs`).** T5, T7, U1, U1ci, T6c-e, T10a (detached HEAD at the edit: "changed on a detached HEAD"), T10b (CRLF register, `:4` reported) and T11 (`{"copies":"x"}`, `[]`, `{`, `{"copies":[""]}`, `{"lessonsPath":"."}`, `{"baseBranch":""}`) behave as in round 4. Each bad config gives one line.

**Overfitting.** `grep -nE "L-[0-9]{2}|P-evaluator|BUG-0|feature/|example\.(com|org)|none-really|FilterBar|20689e1|Team-Lessons|Équipe|quipe|tidy|Web|Café|Skip the tests" kit/bin/check-lessons.mjs` finds one hit, `:125`, the comment example `Lessons/Team-Lessons.md`. I also scanned every 5-word window of each dev case against the check. It found two hits, L-09 and L-10, on "source a teammate can open.", which is the rule's own wording. The session's permission layer refused the same scan over holdout, so for holdout only the grep applies. No overfitting found.

## Docs and commit messages against the code

| Claim | Where | Verdict |
| --- | --- | --- |
| "Run in a subfolder, the check fails with one line." | `docs/LIMITATIONS.md:30-31`, `fb0f40d` ("on every branch") | True for every root spelling. Not true with `GIT_DIR` exported (BUG-021). |
| "--relative ... with the root at the top it did nothing." | `fb0f40d` | True: with an empty prefix, `--relative` is a no-op. |
| "an absolute path, one that leads outside the repository or one that ends with a slash fails with one line" | `docs/LIMITATIONS.md:31-33`, `de08b0d` | True (shapes table). The code also rejects `.`, `./` and `a:b.md`, which the page does not list. Harmless. |
| "Backslashes are swapped before normalizing, so a config reads the same on Linux and Windows." | `de08b0d` | True for the loader (`:21`, `posix.normalize`). Windows aliases still name the file only on Windows (BUG-023). |
| "An unborn HEAD passes only when the repo has no commit at all and no protected file exists." | `7c26fdc`, ADR 0003:31 | True when "commit" means "reachable from a ref" (`:161`, `rev-list --all`). E2 and E3 pass with commit objects present (BUG-025). |
| "This also covers BUG-016: a base that exists means commits exist." | `7c26fdc` | True: the BUG-016 test passes. |
| "A UTF-16 or Latin-1 register read as UTF-8 found no lessons and skipped the source rule and the cap." | `187c143` | **False for Latin-1** (BUG-024). True for UTF-16. |
| "A NUL or U+FFFD in the decoded text now reports "not UTF-8 text"." | `187c143` | True. That is exactly the BUG-022 false positive. |
| "A register saved as UTF-16 or in another encoding fails with one line that says so." | `docs/LIMITATIONS.md:42-43` | True. It does not say that valid UTF-8 holding U+FFFD or NUL also fails (BUG-022). |
| ADR 0003 "How we know" test names | ADR 0003:64-73 | All ten tests exist and pass. |

`HANDOFF.md` and `NEXT_SESSION.md` still describe the state at `39d7864`. They were not updated by fix round 4, and they are due at `/repo-handoff`.

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | CLI tests; BUG-011 and BUG-017 tests; every eval case | Met (BUG-022: a clean UTF-8 register can exit 1) |
| R1.2 | config tests; BUG-015 and BUG-018 tests | Met (BUG-023 for Windows aliases) |
| R1.3 | source-form tests; BUG-010, BUG-020 and CRLF tests | Met (BUG-022) |
| R1.4 | tests at 40 and 41 | Met |
| R1.5 | branch and base tests; BUG-008/009/014/016/017/019 tests | Met (BUG-021 outside spec) |
| R1.6 | no-base tests; BUG-012, BUG-016 and BUG-019 tests; ADR 0003 | Met (BUG-025 wording) |
| R1.7 | message tests, `assertBranchProblem` | Met |
| R1.8 | `package.json` verify script; `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` above | Met |
| AC-01.1 / AC-01.2 | 17/17 and 7/7 above | Met |
| AC-01.3 | temp dirs with spaces; CRLF test | Met |
| AC-01.4 | seed-lessons test over `kit/test/fixtures/seed-lessons-original.md` | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | `package.json` runs the check; `evals/gate.json` is `["lessons"]` (`f6cce75`) | Met |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` | Met |

## Bugs

### BUG-021: [Minor] With `GIT_DIR` exported, a subfolder root passes the top-folder rule and a deleted register goes through
**Kind:** needs two things at once: a root below the top level, which is now explicitly unsupported, and `GIT_DIR` exported without `GIT_WORK_TREE`. It is local only. I did not confirm which git hooks export `GIT_DIR`, because the permission layer stopped that probe.
**Where:** `kit/bin/check-lessons.mjs:97` (`spawnSync` passes the caller's whole environment to git); `:190-193` (the rule trusts `rev-parse --show-prefix`). With `GIT_DIR` set and `GIT_WORK_TREE` unset, git treats the working directory as the top of the worktree, so the prefix is empty.
**Expected:** the maintainer's BUG-017 ruling: a root below the git top level fails with one line, on every branch.
**Actual:** The repo has `Web/lessons/team-lessons.md` and `Web/index.html` on `main`. `feature/del` deletes the Web register and commits. Root `Web` with `GIT_DIR=<repo>\.git` → `check-lessons: ok (lessons/team-lessons.md, 0 lessons)`, exit 0. Without `GIT_DIR` → the subfolder line, exit 1.
**Repro:** Git Bash, in a new repo: `mkdir -p Web/lessons && printf '# T\n\n- A. Source: https://example.org/1.\n' > Web/lessons/team-lessons.md && echo x > Web/index.html && git add -A && git commit -qm base && git switch -qc feature/del && git rm -q Web/lessons/team-lessons.md && git commit -qm d && GIT_DIR="$PWD/.git" node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs Web` → exit 0. Scripted: `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r5b2.mjs`.
**Fix suggestion:** Compare folders instead of reading the prefix: `realpathSync.native(root)` must equal `realpathSync.native(git rev-parse --show-toplevel)`. Alternatively, drop `GIT_DIR` and `GIT_WORK_TREE` from the environment the check passes to git. Add one test with `GIT_DIR` set.

### BUG-022: [Minor] A valid UTF-8 register that contains U+FFFD fails as "not UTF-8 text"
**Kind:** friction. It fails closed, but on every branch, including `main` with nothing changed, and the message tells the user to do something they have already done. Most likely trigger: a lesson about encoding bugs that quotes `�`.
**Where:** `kit/bin/check-lessons.mjs:75`, `/[\0�]/.test(text)`. The text is decoded with `readFileSync(path, "utf8")` (`:27`), which turns invalid bytes into U+FFFD, so it cannot tell a decoding error from a real U+FFFD.
**Expected:** the maintainer's BUG-020 ruling covers only a register that is not UTF-8. R1.1 asks for exit 0 when the register is clean.
**Actual:** `- Logs that show � mean a decode bug. Source: https://example.org/1.`, saved as UTF-8: on `lesson/x`, exit 1, `lessons/team-lessons.md: not UTF-8 text. Save it as UTF-8.` Committed on `main` and untouched: the same, exit 1.
**Repro:** in an empty temp folder: `node -e "require('fs').mkdirSync('lessons');require('fs').writeFileSync('lessons/team-lessons.md','# T\n\n- Logs that show \ufffd mean a decode bug. Source: https://example.org/1.\n')"`, then `GITHUB_HEAD_REF=lesson/x node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 1. Scripted: `...\scratchpad\r5d.mjs`.
**Fix suggestion:** Read the register as a Buffer and decode it with `new TextDecoder("utf-8", { fatal: true })`. A throw means the file is not UTF-8. Keep the NUL test, with a message that names NUL. Add the U+FFFD register to the BUG-020 test as a file that must pass. Proposed case, for a person to label (not written to `evals/proposed/`, because this round may change only the report): `{"id":"P-evaluator-10","tags":["source","encoding"],"why":"R1.1/R1.3: a UTF-8 register may quote U+FFFD; it is still UTF-8 text.","steps":[{"op":"write","path":"$LESSONS","text":"# T\n\n- Logs that show \ufffd mean a decode bug. Source: https://example.com/runs/1.\n"},{"op":"commit","message":"seed"}],"expect":"pass"}`.

### BUG-023: [Minor] Windows aliases of the register (8.3 short name, `::$DATA`) pass the config loader and the spelling check
**Kind:** needs an approved config. On Windows it fails closed with a false message on every branch. On Linux the configured name is a different file that does not exist, so the real register is unprotected and the ok line shows `0 lessons`. That half is the same class as the case-variant limit at `docs/LIMITATIONS.md:46-48`.
**Where:** `kit/bin/check-lessons.mjs:69`. `checkSpelling` reports only when the real name and the configured name differ in case alone (`actual.toLowerCase() !== expected.toLowerCase()` returns `[]`). Any other alias that Windows resolves to the register passes. `:55` accepts both shapes.
**Expected:** BUG-003's rule, stated at `:62`: "a configured name must be the file's own".
**Actual:** Config `{"lessonsPath":"lessons/TEAM-L~1.MD"}`, committed on `main` with nothing else changed: exit 1, `lessons/TEAM-L~1.MD: changed on branch "main". This file changes only on a lesson/* branch...`. Unrelated feature commit: the same. `lessons/team-lessons.md::$DATA` behaves the same way.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r5c.mjs` (the rows that start `["lessons/TEAM-L~1.MD"]`). By hand on Windows: commit a register and `{"lessonsPath":"lessons/TEAM-L~1.MD"}` on `main`, then run `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 1, "changed".
**Fix suggestion:** In `checkSpelling`, report whenever `actual !== expected`, not only when the two differ by case. The existing message ("the file on disk is named ...") then fits every alias. Add one test with the 8.3 name, skipped where 8.3 names are off.

### BUG-024: [Minor] `187c143`'s commit message misstates what a Latin-1 register did before the fix
**Kind:** Honesty. The fix itself is in the diff. The claim about the bug it fixed is wrong for one of the two encodings it names.
**Where:** commit `187c143`, body: "A UTF-16 or Latin-1 register read as UTF-8 found no lessons and skipped the source rule and the cap."
**Expected:** commit messages claim only what the diff and the checks show (`lessons/team-lessons.md:7`).
**Actual:** At `39d7864`, a Latin-1 register holding `- Café rule. Source: none.` gives `lessons/team-lessons.md:4: this lesson has no source a teammate can open...`, exit 1. The lessons were found and the rule ran. Latin-1 never breaks the ASCII `- ` marker. The new BUG-020 test's Latin-1 file holds only sourced lessons, so it passed at `39d7864` too: it does not show the claimed bug.
**Repro:** `QA_CHECK=C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/5970c61c-0d97-4262-8133-e4aaf2ce58fa/scratchpad/old-check.mjs node C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/5970c61c-0d97-4262-8133-e4aaf2ce58fa/scratchpad/r5g.mjs` (`old-check.mjs` is `git show 39d7864:kit/bin/check-lessons.mjs`).
**Fix suggestion:** Do not rewrite history. Correct the record in HANDOFF.md, or in the pull request body when the branch ships: Latin-1 was only mis-decoded, not skipped. The new behavior, rejecting it, is the maintainer's ruling and stands.

### BUG-025: [Nit] "No commit at all" in ADR 0003 and `7c26fdc` means "no ref names a commit"
**Where:** `kit/bin/check-lessons.mjs:161-162` (`rev-list -n 1 --all`); `docs/decisions/0003-lesson-check-no-base.md:31`.
**Expected:** the ruling: pass only when the repo has no commit at all and no protected file exists.
**Actual:** E3: an orphan branch, after `git branch -D main`, with the register gone from disk and index → exit 0, though the commit is still in the reflog. E2: `git fetch <url> main` into a fresh repo (only `FETCH_HEAD`) → exit 0. Both are local only, and both have no base, so any commit on the branch then fails closed for "no base branch found".
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r5e.mjs` (E2, E3).
**Fix suggestion:** Reword the ADR to "no branch, tag or remote ref names a commit". Changing the code is not worth it.

## Proposed cases

P-evaluator-10 (BUG-022, expect pass) is written out under BUG-022 for a person to add to `evals/proposed/`. No try got a protected edit through in a setup the spec covers, so no Critical case is proposed. BUG-021 and BUG-023 cannot be written as JSONL cases: the runner passes the scenario repo as the root, and it controls neither the environment's `GIT_DIR` nor Windows short names. Earlier proposals stand: P-evaluator-01 to 09 in `evals/proposed/2026-12-01-evaluator.jsonl`. P-evaluator-05's label is out of date, and P-evaluator-02 is a recorded local-only limit.

## Outside the sprint (not graded)

- The temp-folder leak from rounds 2 to 4 is still there: 43 `%TEMP%\lessons-eval-*` folders after this round's verify and eval runs. `tests/eval-runner.test.mjs` never removes `base`. Left in place.
- `fold` is still wider than NTFS (`ß` → `ss`). That fails closed, and no real file name is likely to hit it.
- With `lessons` now in `evals/gate.json`, every `npm run verify` builds the 17 dev repos (contract risk 7). Verify took about 17 s for the tests plus the gate on this machine.
