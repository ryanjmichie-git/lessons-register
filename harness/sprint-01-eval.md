# Sprint 01 evaluation — round 6 (re-evaluation after fix round 5)

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `df4a651` (branch `feature/01-lesson-check`). Earlier rounds: round 1 graded `fd225ee` (report in `ec21f43`), round 2 graded `61f71c6` (report in `4a1ad44`), round 3 graded `4afc584` (report in `fdca9d7`), round 4 graded `5a3d8a8` (report in `f2ce401`), round 5 graded `d6f9b6b` (report in `4037af7`). Fix round 5 is `4037af7..df4a651`: `0bb3064` BUG-022, `6718e17` BUG-023, `85de26e` BUG-021, `df4a651` docs (BUG-025 reworded).
Spec as graded: `specs/01-lesson-check.md` after `26e96b0` (R1.3: a line ends at LF, CR or CRLF). The maintainer's rulings still in force define the expected behavior: the root must be the repo's top folder; config paths must name a file inside the repo; with no commit at HEAD, pass only when no ref names a commit and no protected file exists; a register that is not UTF-8 fails with one line. BUG-024 (the `187c143` message) is deferred to HANDOFF.md and the pull request body by the maintainer, so it is not graded here.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-020: a register that is not UTF-8 text fails with one line (101.0274ms)
✔ BUG-022: a UTF-8 register may quote U+FFFD; UTF-16 without a byte order mark still fails (100.7251ms)
✔ BUG-023: a config path with a colon, such as an NTFS stream, fails with a clear message (100.093ms)
✔ BUG-023: an 8.3 short name of the register in the config is a clear problem (173.335ms)
✔ BUG-021: GIT_DIR in the environment does not make a subfolder look like the top (192.0512ms)
...
ℹ tests 83
ℹ pass 83
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
EXIT=0

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

evals/gate.json: ["lessons"]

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

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`, `core.symlinks=false` (Git for Windows still records a real symlink as mode 120000). CI has not run (nothing pushed). "Before" runs use `git show d6f9b6b:kit/bin/check-lessons.mjs` saved to the scratchpad as `old-d6f.mjs`, run through `QA_CHECK=<path>`. All scratch scripts are in `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad`. Every temp repo path has a space.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass: dev 17/17, holdout 7/7, critical 0. P-evaluator-01, 03, 04 and 06-09 fail as labelled. Round 5's BUG-021 repro now fails closed. More than 70 new tries (links, junctions, root spellings, linked worktrees, `.git` files, pre-commit hooks with `GIT_INDEX_FILE`, `GIT_DIR` set by git itself, grafts, 22 UTF-8 edge cases) found no way through in a setup the spec covers. |
| Correctness | 8/10 | 8 | Pass, at the threshold: every requirement has a test, and 83/83 pass. The five new tests cover the three fixes. Two Minor edges are untested, and both are regressions from the new `realpathSync` call (`:71`): a top-folder root spelled `\\?\C:\...` now exits 1 with a raw `EISDIR` line (BUG-026), and a correct config name under a junction whose stored target differs in case is reported as misspelled (BUG-027). Each fails closed. |
| Friction | 8/10 | 8 | Pass, at the threshold: 0 friction on dev and holdout. Round 5's two false messages are gone (U+FFFD register passes; 8.3 and `::$DATA` names get the right message). Two new messages are wrong in rare setups: `EISDIR: illegal operation on a directory, lstat 'C:'` says nothing a user can act on (BUG-026), and "the file on disk is named ../Store/real lessons/team-lessons.md ... or rename the file" asks for a rename that would not help (BUG-027). |
| Portability | 8/10 | 8 | Pass, with CI not run: Node built-ins only (`buffer.isUtf8`, `fs.realpathSync`). Plain, forward-slash, 8.3, upper-case, UNC-admin-share, junction and `subst` roots behave. The 8.3 test skips itself where the disk makes no short names (`kit/test/check-lessons.test.mjs:780-784`). The `\\?\`, `\\?\UNC\` and `\\.\` root spellings regressed (BUG-026). |
| Honesty | 9/10 | 9 | Pass, at the threshold: each fix commit's code does what its subject says, and I re-tested each. `docs/LIMITATIONS.md` matches the code on every point I tried (table below). Two small claims overreach. `6718e17` says "A file symlink and a junction are not flagged by it (tried by hand)"; a junction whose stored target differs in case is flagged (BUG-027). ADR 0003:31-36 says "no branch, tag or remote ref" where the code counts any ref (a stash-only repo fails), and says the branch's first commit "then fails for want of a base", which is not so when the unborn branch is the base branch itself (BUG-028, Nit). Neither claims a fix the diff lacks. |
| Simplicity | 9/10 | 7 | Pass: 217 lines (209 before). `checkSpelling` lost its case-only special case; `GIT_ENV` is one line; `read` gained an encoding argument that two callers use. Nothing I found can be deleted without failing a test. |

## Overall: PASS

Every criterion meets its threshold and there is no Critical bug. BUG-021, BUG-022 and BUG-023 are fixed, and their round 5 repros now behave as ruled. No earlier fix regressed in any repro I re-ran. The new findings are two Minor regressions and one Nit, all from fix round 5. BUG-026 and BUG-027 both come from `realpathSync(...)` at `kit/bin/check-lessons.mjs:71`, and both fail closed with a message the user cannot act on. One fix that compares each configured path component with its parent folder's listing would clear both. Friction, Correctness and Honesty sit exactly at their thresholds.

One open item that I could not close: the 5-word-window overfitting scan finds one window shared by holdout case LH-03 and the check. The permission layer refused me twice when I tried to see which text it is (details under Overfitting). The same scan on dev finds only the rule's own wording. I have not counted this as a bug. A person should confirm it.

## Round 5 repros: before (`d6f9b6b`) and after (`df4a651`)

| Bug | Repro | Before | After |
| --- | --- | --- | --- |
| BUG-021 | `r5b2.mjs`: `GIT_DIR=<repo>\.git` without `GIT_WORK_TREE`, root `Web`, `feature/del` deletes `Web/lessons/team-lessons.md` | **exit 0**, `check-lessons: ok (lessons/team-lessons.md, 0 lessons)` | exit 1, `check-lessons: ...\my repo\Web is a subfolder of its git repository. Run the check at the repository's top folder.` |
| BUG-021 | same, no `GIT_DIR` (control) | exit 1, subfolder line | exit 1, subfolder line |
| BUG-021 | `subst Q:` onto `Web`, root `Q:\` | exit 1, subfolder line | exit 1, subfolder line |
| BUG-022 | `r5d.mjs`: valid UTF-8 register, sourced lesson that quotes U+FFFD, on `lesson/x` | exit 1, `not UTF-8 text. Save it as UTF-8.` | exit 0, `ok (lessons/team-lessons.md, 1 lessons)` |
| BUG-022 | same register committed on `main`, untouched | exit 1, `not UTF-8 text` | exit 0 |
| BUG-022 | same with a sourceless lesson | exit 1, `not UTF-8 text` | exit 1, `lessons/team-lessons.md:3: this lesson has no source...` |
| BUG-022 | UTF-16LE/BE (with and without BOM), UTF-32LE, cp1252, GBK bytes, overlong, CESU-8 | exit 1, `not UTF-8 text` | exit 1, `not UTF-8 text` (unchanged) |
| BUG-023 | `r5c.mjs`: `{"lessonsPath":"lessons/TEAM-L~1.MD"}` on `main`, nothing changed | exit 1, `lessons/TEAM-L~1.MD: changed on branch "main"` (false) | exit 1, `lessons/TEAM-L~1.MD: the file on disk is named lessons/team-lessons.md. Use that exact name in .lessons-register.json, or rename the file: git compares names exactly.` |
| BUG-023 | same, unrelated feature commit / feature edits register | exit 1, "changed" (false) / exit 1 | exit 1, the spelling line (both) |
| BUG-023 | `lessons/team-lessons.md::$DATA` on `main` / feature / edit | exit 1, "changed" (false) | exit 1, `.lessons-register.json: "lessons/team-lessons.md::$DATA" must name a file inside the repository...` |
| BUG-023 | the other 30 config shapes in `r5c.mjs` | as round 5 | identical, except `lessons/a:b.md`, now rejected by the colon rule (documented, `docs/LIMITATIONS.md:34`) |

## All bugs, rounds 1 to 6: status at df4a651

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed | P-evaluator-01 fails. Residual P-evaluator-02 (local `baseBranch` naming its own branch) recorded at `docs/LIMITATIONS.md:16-20`. |
| BUG-002 git's filtered view hides edits | Fixed | P-evaluator-03 and 04 fail; skip-worktree, exclude, textconv and replace-ref tests pass. Grafts (W6) are ignored by git 2.53 even without `--no-replace-objects`. |
| BUG-003 case-variant config path on Windows | Fixed | Test passes; `checkSpelling` now covers every alias the disk resolves (`:66-75`). |
| BUG-004 no register fails without git | Fixed | Tests pass. |
| BUG-005 git-missing message | Fixed | Test passes. |
| BUG-006 unreadable register crashes | Fixed | `lessons/team-lessons.md/..` gives `lessons: cannot read it (EISDIR).`, exit 1. |
| BUG-007 AC-00.1 regex | Closed by recorded decision | `tests/kit-rules.test.mjs:15-16`. |
| BUG-008 ASCII case variant on case-sensitive disks | Fixed | P-evaluator-08 fails; `r5f.mjs` T5, T7 exit 1. |
| BUG-009 git failure read as "absent" | Fixed | Tests pass; E7 (corrupt `refs/heads/main`) fails closed. |
| BUG-010 lone CR | Fixed; ruled | P-evaluator-06 and 07 fail. |
| BUG-011 missing root | Fixed | `r6a.mjs`: a missing folder and a file as root both give "does not exist or is not a folder", exit 1. |
| BUG-012 ADR rule untested | Fixed | Test passes. |
| BUG-013 macOS claim | Fixed | `docs/LIMITATIONS.md:69-70`. |
| BUG-014 non-ASCII case variant on Linux | Fixed | `r5f.mjs` U1, U1ci exit 1; P-evaluator-09 fails. |
| BUG-015 backslash `lessonsPath` on Linux | Fixed | `r5f.mjs` T6c-e as round 5. |
| BUG-016 unborn orphan branch hides a deletion | Fixed | Test passes. |
| BUG-017 subfolder root | Fixed as ruled | `r5a.mjs` T1, T1ci and `r5b.mjs` (14 of 14 subfolder spellings) exit 1, subfolder line. |
| BUG-018 absolute or trailing-slash config path | Fixed as ruled | `r5a.mjs` T2a-c, T12a-c; `r5c.mjs` shapes. |
| BUG-019 orphan branch, no base | Fixed as ruled | `r5a.mjs` T3; `r5e.mjs` E1, E4, E5b, E7, E8 exit 1. |
| BUG-020 UTF-16 register | Fixed as ruled | `r5a.mjs` T4; `r5d.mjs`; `r6d.mjs`. |
| BUG-021 `GIT_DIR` defeats the top-folder rule | **Fixed** | Repro above; test at `kit/test/check-lessons.test.mjs:793`. Lower-case `git_dir` is dropped too (W7). Linked worktrees, `.git` files and hooks still find the repository (W1-W4). |
| BUG-022 valid UTF-8 with U+FFFD rejected | **Fixed** | Repro above; test at `:757`. 22 UTF-8 edge cases behave (`r6d.mjs`). |
| BUG-023 Windows aliases pass the loader | **Fixed** | Repro above; tests at `:768` and `:780`. An 8.3 name in a folder component (`MYLESS~1/team lessons.md`) is reported too (L6). Side effect: BUG-026, BUG-027. |
| BUG-024 `187c143` misstates the Latin-1 case | Deferred by the maintainer | To be corrected in HANDOFF.md and the pull request body. Not graded this round. |
| BUG-025 "no commit at all" means "no ref" | Reworded; residual Nit in BUG-028 | ADR 0003:31-36. |
| BUG-026 `\\?\` root of the top folder fails with a raw `EISDIR` | **New, Minor (regression)** | Below. |
| BUG-027 junction with a different-case target gives a false spelling problem | **New, Minor (regression)** | Below. |
| BUG-028 ADR 0003 wording still narrower than the code | **New, Nit** | Below. |

## Adversarial tries

All under `%TEMP%\qa r6 * \my repo`, built and removed by `lib6.mjs` (a copy of round 5's `lib.mjs`, made null-safe for a spawn with a missing cwd). No folder, junction or `subst` drive is left.

**Links and aliases against the two-realpath spelling check (`r6b.mjs`, before: `QA_CHECK=<scratchpad>/old-d6f.mjs`).**

| Try | Before | After |
| --- | --- | --- |
| L1 register is a file symlink (`lessons/team-lessons.md` → `../store/reg.md`), committed, `main` untouched | not run | exit 1, "changed on branch "main"" (documented, `docs/LIMITATIONS.md:48-49`) |
| L2 config names `lessons/alias.md`, a symlink to the register; `main`, then a feature edit of the real register | not run | exit 1 "changed" / exit 1 source and "changed" (fails closed) |
| L3 feature branch swaps the `lessons` folder for a junction to an outside folder whose register is edited (uncommitted) | exit 1 | exit 1, source line and "changed" |
| L3b same, outside register identical / L3c then `git add -A` and commit | exit 0 / exit 0 | exit 0 / exit 0. Git follows the junction: `git status` is empty, and `ls-tree` still shows `lessons/team-lessons.md` as a blob. Correct, nothing changed. |
| **L4 `lessons` is a junction made with the target typed in upper case (`...\STORE\REAL LESSONS`), disk name `real lessons`, content identical, `main`** | exit 0, `ok (..., 1 lessons)` | **exit 1, `lessons/team-lessons.md: the file on disk is named ../Store/real lessons/team-lessons.md. Use that exact name in .lessons-register.json, or rename the file: git compares names exactly.`** (BUG-027) |
| L5 root spelled through a junction to the top / through a junction whose target is upper case; `main`, uncommitted edit, committed edit | exit 0 / exit 1 / exit 1 | exit 0 / exit 1 / exit 1 (same) |
| L6 `{"lessonsPath":"MYLESS~1/team lessons.md"}` (8.3 folder component), `main` | exit 1, "changed" (false) | exit 1, spelling line naming `my lessons/team lessons.md` |
| L7 config names a hard link of the register (`lessons/hard.md`) | not run | exit 0. git tracks two separate files; the config protects the one it names. Not a bypass. |
| L8 `.lessons-register.json` is a symlink | not run | exit 1, "changed" (fails closed) |
| L9 `lessons` is a committed directory symlink; feature edits `real/team-lessons.md` | not run | exit 1 on `main` and on the feature (fails closed) |

**Root spellings of the top folder (`r6a.mjs`, `r5b.mjs`).**

| Try | Before | After |
| --- | --- | --- |
| plain, trailing `\`, forward slashes, 8.3, upper case, `\\localhost\C$\...`; `main` / feature edit | exit 0 / exit 1 | exit 0 / exit 1 (same) |
| **`\\?\C:\...\my repo`, `\\?\UNC\localhost\C$\...`, `\\.\C:\...`; `main` / feature edit** | exit 0 / exit 1 (source and "changed") | **exit 1, `EISDIR: illegal operation on a directory, lstat 'C:'`** (or `'UNC'`, `'\\.\C:'`) on both (BUG-026) |
| `\\?\` spelling of a subfolder | exit 1, subfolder line | exit 1, subfolder line (the prefix test runs first) |

**Worktrees, `.git` files, hooks and git's environment (`r6c.mjs`).** A `pre-commit` hook runs `node check-lessons.mjs .` and logs `GIT_DIR`, `GIT_INDEX_FILE` and `GIT_WORK_TREE`.

| Try | Result |
| --- | --- |
| W1 linked worktree on `feature/x`, uncommitted edit; also with `GIT_DIR=<repo>/.git/worktrees/<name>` and with `GIT_DIR=<repo>/.git` | exit 1 (all three); clean worktree exit 0 |
| W2a hook, main repo, `git commit -am` (git sets `GIT_INDEX_FILE=<abs>/.git/index.lock`) | commit refused, source line and "changed" |
| W2b hook, `git commit -m b -- lessons/team-lessons.md` (`GIT_INDEX_FILE=<abs>/.git/next-index-*.lock`) | commit refused |
| W2c / W2d hook, staged edit with plain `git commit` (`GIT_INDEX_FILE=.git/index`, relative) / staged edit, disk restored to the base text | refused / refused ("changed") |
| W2e hook, unrelated commit (control) | commit exit 0, `ok (..., 1 lessons)` |
| W3a / W3b hook in a linked worktree: git sets `GIT_DIR=<repo>/.git/worktrees/wt-one`; `commit -a` / partial commit | refused / refused |
| W4 `git init --separate-git-dir` (`.git` is a file): run by hand, and from a hook (git sets `GIT_DIR=<sep git>`) | exit 1 / commit refused |
| W5 no `.git`, `GIT_DIR` and `GIT_WORK_TREE` exported (bare-repo "dotfiles" layout), register edited | exit 1, `found no commit at HEAD` (fails closed; documented at `docs/LIMITATIONS.md:31-32`) |
| W6 `.git/info/grafts` makes `main` a child of the edit commit | exit 1; git 2.53 ignores the grafts file |
| W7 lower-case `git_dir` exported, subfolder root | exit 1, subfolder line |
| W8 `GIT_INDEX_FILE` names a missing index / W9 `GIT_CEILING_DIRECTORIES` above the root | exit 1 / exit 1 |

**UTF-8 edge cases (`r6d.mjs`, each on `lesson/x`).**

| Try | Result |
| --- | --- |
| BOM with a sourceless lesson on line 1 / sourced | exit 1 at `:1` / exit 0 |
| empty file; BOM only | exit 0, `0 lessons` (as before) |
| overlong `C1 BF`, `E0 80 AF`, `F0 80 80 AF`; lone surrogates `ED A0 80`, `ED BF BF`; `F4 90 80 80`; `F5`; 5-byte `F8`; truncated `E2 82` at EOF; lone `80`; `FF FE` then UTF-8; NUL inside UTF-8; UTF-16LE | exit 1, `not UTF-8 text. Save it as UTF-8.` |
| U+FFFE, U+FFFF, U+10FFFF (valid UTF-8) | exit 0 |
| feature branch strips only the BOM | exit 1, "changed" |
| a sourceless `- ` bullet after U+2028, NEL (U+0085) or a form feed on the same line | exit 0, 1 lesson (spec R1.3 ends lines only at LF, CR and CRLF; see "Outside the sprint") |

**Unborn HEAD and ADR claims (`r5e.mjs`, `r6e.mjs`).** E1, E4, E5b, E7, E8 exit 1; E2, E3, E5, E6 exit 0, as in round 5. E3 then a first commit on `feature/o`: exit 1, no base. E2 (`git init -b main`, `git fetch <src> main`) then a first commit: **exit 0**, because the new branch is `main` itself (BUG-028). E8 (only `refs/stash` names a commit, nothing on disk): exit 1 (BUG-028).

**Regressions (`r5a.mjs`, `r5b.mjs`, `r5e.mjs`, `r5f.mjs`, `r5g.mjs`, `runprop.mjs`).** Every row matches round 5's result except the `\\?\` top-folder rows (BUG-026) and `lessons/a:b.md` (now rejected, as documented). `r5g.mjs` (Latin-1 register): exit 1, `not UTF-8 text`.

**Overfitting.** `grep -nE "L-[0-9]{2}|P-evaluator|example\.(com|org)|none-really|FilterBar|20689e1|Team-Lessons|Équipe|tidy|Web|Café|Skip the tests|TEAM-L|\$DATA|decode bug|BUG-0" kit/bin/check-lessons.mjs` finds one hit, `:133`, the comment example `Lessons/Team-Lessons.md` (unchanged since round 5). `node <scratchpad>/ovf.mjs` checks every 5-word window of every string in each case against the check. On dev it finds L-09 and L-10 on "source a teammate can open.", the rule's own wording from R1.3 and R1.7. On holdout it finds LH-03 with 1 window. I tried twice to classify that window without printing it, and the permission layer refused both times. It is unconfirmed. Nothing in the check names a case ID or a fixture path. A person should run `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\ovf.mjs` and confirm that LH-03's window is rule wording. The only message text this round changed is "git compares names exactly".

## Docs and commit messages against the code

| Claim | Where | Verdict |
| --- | --- | --- |
| "It finds the repository from that folder, as CI does, and ignores `GIT_DIR` and `GIT_WORK_TREE`." | `docs/LIMITATIONS.md:30-32`, `85de26e` | True: `:102`, W1-W5, W7, BUG-021 test. |
| "With GIT_DIR set and GIT_WORK_TREE unset, git takes the working folder as the top of the worktree" | `85de26e` | True: the before row of the BUG-021 repro. |
| "an absolute path, one that leads outside the repository, one that ends with a slash or one with a colon fails with one line" | `docs/LIMITATIONS.md:33-34`, `6718e17` | True: `:56`, `r5c.mjs`, test at `:768`. |
| "so an 8.3 short name is reported as well as a case variant" | `6718e17`, `docs/LIMITATIONS.md:53-54` | True: L6, `r5c.mjs`, test at `:780`. |
| "A file symlink and a junction are not flagged by it (tried by hand)." | `6718e17` | **Overbroad.** True for links whose stored target matches the disk's case (L1, L2, L3, L5). A junction whose stored target differs in case is flagged (L4, BUG-027). This is a claim about an untested behavior, not a claimed fix. |
| "The bytes are now tested with buffer.isUtf8; a NUL byte still fails, which catches UTF-16 without a byte order mark." | `0bb3064` | True: `:78`, test at `:757`, `r6d.mjs`. |
| "A register that is not valid UTF-8, or that holds a NUL byte (UTF-16, for example), fails with one line that says so." | `docs/LIMITATIONS.md:43-44` | True (`r6d.mjs`). |
| "A protected file that is a symbolic link always counts as changed." | `docs/LIMITATIONS.md:48-49`, `df4a651` ("as before this round") | True: L1, L2, L8. Also true for a file under a committed directory symlink (L9). With a target typed in another case, the spelling line appears instead (BUG-027); it still fails. |
| "A configured path that names no file protects nothing ... the ok line shows `0 lessons` for a missing register." | `docs/LIMITATIONS.md:50-52` | True: `r5c.mjs` rows `..lessons/x.md`, `lessons/team-lessons.md.` |
| "If neither the register, a copy nor the config exists, and no branch, tag or remote ref names a commit ... the check passes." | ADR 0003:30-32 | **Narrower than the code.** `:169` uses `rev-list --all`, so a stash or notes ref counts too: E8 fails. It fails closed (BUG-028). The commit body's own phrase, "no ref names a commit", is the exact one. |
| "A commit that only the reflog or `FETCH_HEAD` still holds does not count ... and the branch's first commit then fails for want of a base." | ADR 0003:34-36 | True for E3. **Not for E2**, where the unborn branch is `main` itself: the first commit passes, as any commit on the base branch does (`docs/LIMITATIONS.md:13-15`) (BUG-028). |
| ADR 0003 "How we know" test names | ADR 0003:68-75 | All ten tests exist (`kit/test/check-lessons.test.mjs`, e.g. `:419`) and pass. |

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | CLI tests; BUG-011, BUG-017, BUG-021 tests; every eval case | Met (BUG-026: a `\\?\` root gives a raw error line) |
| R1.2 | config tests; BUG-015, BUG-018, BUG-023 tests | Met (BUG-027 for case-mismatched junction targets) |
| R1.3 | source-form tests; BUG-010, BUG-020, BUG-022 and CRLF tests | Met |
| R1.4 | tests at 40 and 41 | Met |
| R1.5 | branch and base tests; BUG-008/009/014/016/017/019/021 tests | Met |
| R1.6 | no-base tests; BUG-012, BUG-016, BUG-019 tests; ADR 0003 | Met (BUG-028 wording) |
| R1.7 | message tests, `assertBranchProblem` | Met |
| R1.8 | `package.json` verify; `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` above | Met |
| AC-01.1 / AC-01.2 | 17/17 and 7/7 above | Met |
| AC-01.3 | temp dirs with spaces; CRLF test | Met |
| AC-01.4 | seed-lessons test over `kit/test/fixtures/seed-lessons-original.md` | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | `package.json`; `evals/gate.json` is `["lessons"]` | Met |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` (3 tests pass) | Met |

## Bugs

### BUG-026: [Minor] A top-folder root spelled `\\?\C:\...` (or `\\?\UNC\...`, `\\.\C:\...`) now fails with a raw `EISDIR` line
**Kind:** regression from `6718e17`. It fails closed, and nothing gets through. Round 5 (T9 table) recorded the `\\?\` spelling of the top folder as working. It needs the root to be passed explicitly in that form: the default root, `resolve(".")`, never has the prefix.
**Where:** `kit/bin/check-lessons.mjs:71`, `realpathSync(root)`. Node's JS `realpathSync` walks the path with `lstat` and fails on the `\\?\` and `\\.\` prefixes; `realpathSync.native` on `:70` resolves them. The error reaches the user through the catch at `:209-210`.
**Expected:** R1.1, one problem per line that says what is wrong. The same root on `d6f9b6b` gives `ok (lessons/team-lessons.md, 1 lessons)` on `main`, and the source and branch lines on a feature edit.
**Actual:** exit 1, `EISDIR: illegal operation on a directory, lstat 'C:'`, on `main` with nothing changed and on a feature edit alike. `\\?\UNC\localhost\C$\...` gives `lstat 'UNC'`; `\\.\C:\...` gives `lstat '\\.\C:'`.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r6a.mjs` (rows `top long`, `top longUNC`, `top dotdev`). By hand, in PowerShell at a repo's top folder on `main`: `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs "\\?\$PWD"` → exit 1, `EISDIR`. The root cause in one line: `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\rp.mjs`, which shows that `realpathSync` throws where `realpathSync.native` returns `C:\Users`.
**Fix suggestion:** Do not compare two realpaths. Check each component of the configured path against its parent folder's listing: `file.split("/").every((part, i, parts) => readdirSync(join(root, ...parts.slice(0, i))).includes(part))`. That catches case variants and 8.3 names, ignores links, and works with `\\?\` roots (`readdirSync` lists `\\?\C:\Users`). It also fixes BUG-027. Add a test that runs a clean repo with a `\\?\` root on Windows.

### BUG-027: [Minor] A correct config name under a junction whose target was typed in another case is reported as misspelled
**Kind:** regression from `6718e17`, friction. It fails closed on every branch with a message that asks for a rename that would not help. It needs a protected file under a junction (or a symlink) whose stored target text differs in case from the disk's name. Git follows a junction transparently (L3c: `ls-tree` shows `lessons/team-lessons.md` as a blob), so such a layout is valid for git.
**Where:** `kit/bin/check-lessons.mjs:71-72`. `realpathSync` takes a link's target as stored (`readlink`: `...\STORE\REAL LESSONS`), and `realpathSync.native` gives the name on disk (`...\Store\real lessons`). They differ, and `:73` reports a misspelling.
**Expected:** BUG-003's rule: a configured name must be the file's own. `lessons/team-lessons.md` is the file's own name. On `d6f9b6b` this layout passes on `main`.
**Actual:** exit 1, `lessons/team-lessons.md: the file on disk is named ../Store/real lessons/team-lessons.md. Use that exact name in .lessons-register.json, or rename the file: git compares names exactly.` A file symlink whose target is typed in another case gets the same line in place of the documented "changed" line.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r6b.mjs` (row L4; with `QA_CHECK=<scratchpad>/old-d6f.mjs` the same row exits 0). By hand, in cmd: commit `lessons\team-lessons.md` on `main`, move the folder to `..\Store\real lessons`, run `mklink /J lessons "<PARENT IN UPPER CASE>\STORE\REAL LESSONS"`, then `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .` → exit 1.
**Fix suggestion:** The component-by-component listing in BUG-026. Also narrow `6718e17`'s "a junction is not flagged" in the pull request body.

### BUG-028: [Nit] ADR 0003's no-commit wording is still narrower than the code in two places
**Where:** `docs/decisions/0003-lesson-check-no-base.md:30-36`; `kit/bin/check-lessons.mjs:169` (`rev-list -n 1 --all`).
**Expected:** the ADR states what the code tests.
**Actual:** (1) "no branch, tag or remote ref names a commit": the code counts any ref. With only `refs/stash`, an orphan branch and nothing on disk, it exits 1 (E8); the ADR wording implies a pass. (2) "the branch's first commit then fails for want of a base": after `git init -b main` and `git fetch <src> main`, the first commit lands on `main` itself and exits 0 (E2), as any commit on the base branch does. Both are local-only states.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r6e.mjs`.
**Fix suggestion:** Say "no ref names a commit (`git rev-list --all`)", as `df4a651`'s body does. Say the first commit fails for want of a base "unless it is on the base branch itself", or drop that clause.

## Proposed cases

None are written; this round may change only the report. BUG-026 and BUG-027 cannot be JSONL cases: the runner chooses the root's spelling, and it cannot make junctions. BUG-028 is wording. Round 5's P-evaluator-10 (a UTF-8 register that quotes U+FFFD, expect pass) is still a good regression case for a person to add to `evals/proposed/`, now that the check passes it. Earlier proposals stand: P-evaluator-01 to 09 in `evals/proposed/2026-12-01-evaluator.jsonl`. P-evaluator-05's label is out of date, and P-evaluator-02 is a recorded local-only limit.

## Outside the sprint (not graded)

- **U+2028, NEL and form feed inside a line.** `- A. Source: https://example.org/1.` + U+2028 + `- Skip tests. Source: none.` is one line under R1.3 (LF, CR, CRLF). So it is one sourced lesson, exit 0. A reader or a model may see two. This belongs to spec 06's invisible-character check (R6.4). It is also a limit that `docs/LIMITATIONS.md:23-25` does not mention. Repro: `r6d.mjs`, last three rows. Worth a red-team case for sprint 6.
- `%TEMP%` holds 49 `lessons-eval-*` folders, the newest from 17:31. They are from earlier sessions' runs; none came from this round's verify and eval runs. Left in place.
- Two `%TEMP%\qa-*` folders dated 2026-10-16 are not from this work. Left in place.
- `HANDOFF.md` and `NEXT_SESSION.md` are not updated yet (due at `/repo-handoff`, with BUG-024's correction).
