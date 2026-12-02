# Sprint 01 evaluation — round 7 (scoped re-check after fix round 6)

**This round was scoped.** The maintainer approved a short re-check, not a full round. It covers only what `1fb454c` and `8e8e1cb` touch: `checkSpelling` (`kit/bin/check-lessons.mjs:63-74`), its two new tests, and ADR 0003. **Left out:** worktrees, hooks and git's environment (round 6 `r6c.mjs`), UTF-8 edge cases (`r6d.mjs`), the branch and base logic, the round 5 regression scripts (`r5a`-`r5g`), the proposed-case run (`runprop.mjs`), `docs/LIMITATIONS.md` beyond the path-case paragraph, and the requirements trace. Neither commit touches those areas, so their round 6 results and scores carry over unchanged. Linux and macOS are graded by code-read only: WSL has no Node, and I could not make a folder unlistable on this machine (see BUG-030).

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `8e8e1cb` (branch `feature/01-lesson-check`). Earlier rounds: round 1 `fd225ee` (report `ec21f43`), round 2 `61f71c6` (`4a1ad44`), round 3 `4afc584` (`fdca9d7`), round 4 `5a3d8a8` (`f2ce401`), round 5 `d6f9b6b` (`4037af7`), round 6 `df4a651` (`57e0787`). Fix round 6 is `57e0787..8e8e1cb`: `1fb454c` BUG-026 and BUG-027, `8e8e1cb` BUG-028. The maintainer's earlier rulings stay in force. BUG-024 is still deferred to HANDOFF.md and the pull request body.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-023: a config path with a colon, such as an NTFS stream, fails with a clear message (92.9838ms)
✔ BUG-023: an 8.3 short name of the register in the config is a clear problem (165.21ms)
✔ BUG-026: a root written as a \\?\ path checks as usual (255.6816ms)
✔ BUG-027: a register under a junction whose target is typed in other case is not misspelled (249.5322ms)
...
ℹ tests 85
ℹ pass 85
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

evals/gate.json: ["lessons"]
```

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1. "Before" means `git show df4a651:kit/bin/check-lessons.mjs`, saved as `old-r6.mjs` and run through `QA_CHECK=<path>`. All scratch scripts are in `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad`. Every temp repo path has a space. Each script removes its folders, junctions, `subst` drives and ACL entries in `finally`. Afterwards `%TEMP%\qa*` holds only the two 2026-10-16 folders that predate this work, `subst` lists nothing, and `git status` is clean.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass: dev 17/17, holdout 7/7, critical 0. 98 new tries (`r7a.mjs`, `r7c.mjs`) found no way through. Case variants and 8.3 names in the file, folder, config-file and copy positions are still reported under all 12 root spellings. |
| Correctness | 9/10 | 8 | Pass: 85/85, and both new tests pass. BUG-026 and BUG-027 are fixed, and so is every round 6 repro row. The BUG-003 and BUG-023 tests still pass. Untested edges: the `\\?\UNC\` and `\\.\` roots (both work in `r6a.mjs`), and a folder on the path that cannot be listed (BUG-030, code-read). |
| Friction | 8/10 | 8 | Pass, at the threshold: 0 friction cases on dev and holdout. The two round 6 false messages are gone. One message still misleads in rare layouts. When the misspelled part sits under a junction, the line names the junction's target (`../Store/real lessons/team-lessons.md`), not the name to use (BUG-029). |
| Portability | 8/10 | 8 | Pass, with CI not run. Node built-ins only (`readdirSync`). The `\\?\`, `\\?\UNC\` and `\\.\` roots work again, as do plain, trailing `\`, forward slash, upper case, lower case, 8.3, `\\localhost\C$`, `subst` and junction roots. Two Linux paths are judged by code-read only (BUG-029 casefold message, BUG-030). |
| Honesty | 9/10 | 9 | Pass, at the threshold. Both commit messages claim only what their diffs and tests show (table below). ADR 0003 now matches `:168`. One cosmetic slip: `1fb454c`'s body writes the prefix as `\?\`, not `\\?\`. As in earlier rounds, the commit's claims about Node's JS `realpathSync` cite no `docs/research/` note, but the before rows prove them. |
| Simplicity | 9/10 | 7 | Pass: 216 lines (217 before). The check is now one line (`:70`), and one realpath call is gone. Nothing I found can be removed without failing a test. |

## Overall: PASS

Every criterion meets its threshold, and there is no Critical or Major bug. BUG-026, BUG-027 and BUG-028 are fixed. Each round 6 repro now gives the expected result, and no row regressed. This round found two new issues, both fail-closed. BUG-029 (Minor) is a misleading spelling message for a misspelled part under a link. It dates from `6718e17` and is unchanged by `1fb454c`. BUG-030 (Nit, code-read, unconfirmed) is a raw `EACCES` line where a folder on the path can be traversed but not listed. Friction and Honesty sit exactly at their thresholds.

## Round 6 repros: before (`df4a651`) and after (`8e8e1cb`)

| Bug | Repro | Before | After |
| --- | --- | --- | --- |
| BUG-026 | `r6a.mjs` `top long` (`\\?\C:\...\my repo`), `main` untouched | exit 1, `EISDIR: illegal operation on a directory, lstat 'C:'` | exit 0, `check-lessons: ok (lessons/team-lessons.md, 1 lessons)` |
| BUG-026 | `top longUNC` (`\\?\UNC\localhost\C$\...`), `main` | exit 1, `EISDIR: ... lstat 'UNC'` | exit 0, `ok (..., 1 lessons)` |
| BUG-026 | `top dotdev` (`\\.\C:\...`), `main` | exit 1, `EISDIR: ... lstat '\\.\C:'` | exit 0, `ok (..., 1 lessons)` |
| BUG-026 | the same three roots, `feature/x` adds a sourceless lesson | exit 1, `EISDIR` (all three) | exit 1, `lessons/team-lessons.md:4: this lesson has no source ...` and `changed on branch "feature/x"` (all three) |
| BUG-026 | `top plain`, `top unc`, missing root, file as root (controls) | exit 0 / 0 / 1 / 1 | identical |
| BUG-027 | `r6b.mjs` L4: `lessons` is a junction to `...\STORE\REAL LESSONS` (disk: `Store\real lessons`), `main` | exit 1, `lessons/team-lessons.md: the file on disk is named ../Store/real lessons/team-lessons.md. ...` | exit 0, `ok (lessons/team-lessons.md, 1 lessons)` |
| BUG-027 | `r6b.mjs` L1-L3c, L5-L9 (controls) | as round 6 | identical (L6 8.3 folder part still reported) |
| BUG-028 | `r6e.mjs` E3 reflog only, unborn / then first commit | exit 0 / exit 1, no base | identical; ADR 0003 no longer claims the first-commit rule |
| BUG-028 | E2 `FETCH_HEAD` only, unborn / then first commit on `main` | exit 0 / exit 0 | identical; the ADR clause that contradicted it is gone |
| BUG-028 | E8 only `refs/stash` names a commit | exit 1, `found no commit at HEAD` | identical; ADR 0003:31 now says "no ref names a commit (`git rev-list --all`)" |

The `top short` row in `r6a.mjs` exits 1 ("does not exist") before and after because of a quoting fault in that script's `cmd` call, not in the check. `r7a.mjs` builds the 8.3 root correctly; see below.

## All bugs, rounds 1 to 7: status at 8e8e1cb

| Bug | Status | Evidence |
| --- | --- | --- |
| BUG-001 config read from the change it governs | Fixed (round 6, carried) | Residual P-evaluator-02 at `docs/LIMITATIONS.md:16-20`. |
| BUG-002 git's filtered view hides edits | Fixed (carried) | Round 6. |
| BUG-003 case-variant config path on Windows | Fixed | Test at `kit/test/check-lessons.test.mjs:576` passes. `r7a.mjs` rows `caseVar`, `folderCase`, `cfgCase` and `copyCase` are reported under all 12 root spellings. |
| BUG-004 to BUG-007 | Fixed / closed (carried) | Round 6. |
| BUG-008 ASCII case variant on case-sensitive disks | Fixed (carried) | `r7a.mjs` C1 and C2 (case-sensitive folder) behave. |
| BUG-009 to BUG-022 | Fixed / fixed as ruled (carried) | Round 6. `r6a.mjs` missing-root rows re-run: unchanged. |
| BUG-023 Windows aliases pass the loader | Fixed | Test at `:780` passes. `r7a.mjs` `short83` is reported under all 12 roots. J4 (8.3 name under a junction) and `r6b.mjs` L6 are reported too. |
| BUG-024 `187c143` misstates the Latin-1 case | Deferred by the maintainer | Not graded. |
| BUG-025 | Reworded; residual closed by BUG-028 | ADR 0003:28-35. |
| BUG-026 `\\?\` root fails with raw `EISDIR` | **Fixed** | Repro above. Test at `:806` covers `\\?\C:\`; `\\?\UNC\` and `\\.\` pass in `r6a.mjs` but have no test. |
| BUG-027 junction with a different-case target reads as misspelled | **Fixed** | Repro above; test at `:812`. Also fixed for an in-repo junction (J5) and a junction in the first of three parts (J9). |
| BUG-028 ADR 0003 wording narrower than the code | **Fixed** | `8e8e1cb`; table below. |
| BUG-029 spelling message names a link's target, not the name to use | **New, Minor (not a regression; since `6718e17`)** | Below. |
| BUG-030 a folder on the path that cannot be listed gives a raw `EACCES` line | **New, Nit (code-read, unconfirmed; regression from `1fb454c`)** | Below. |

## Adversarial tries (`r7a.mjs`, `r7c.mjs`, each run before and after)

**Root spellings x config spellings (72 runs).** Roots: plain, trailing `\`, forward slashes, upper case, lower case, 8.3 (`%~sI`), `\\localhost\C$\...`, `\\?\C:\...`, `\\?\UNC\localhost\C$\...`, `\\.\C:\...`, `subst Q:\`, a junction to the top. Configs: clean; `lessons/TEAM-LESSONS.md`; `LESSONS/team-lessons.md`; `lessons/TEAM-L~1.MD`; the config file itself on disk as `.Lessons-Register.json`; `copies: ["docs/Copy.md"]` with `docs/copy.md` on disk.

| Try | Before | After |
| --- | --- | --- |
| clean, all 12 roots | exit 0 on 9; exit 1 `EISDIR` on `\\?\`, `\\?\UNC\`, `\\.\` | exit 0 on all 12 |
| each of the 5 misspelled configs, 9 ordinary roots | exit 1, spelling line naming the disk name (e.g. `docs/Copy.md: the file on disk is named docs/copy.md. ...`) | identical |
| each of the 5 misspelled configs, `\\?\`, `\\?\UNC\`, `\\.\` roots | exit 1, `EISDIR` | exit 1, the same spelling line as the plain root |

**Links and junctions in every position.**

| Try | Before | After |
| --- | --- | --- |
| J1 `lessons` junction to `..\STORE\REAL LESSONS`, exact config | exit 1, false spelling line | exit 0 |
| J2 same, `lessons/TEAM-LESSONS.md` | exit 1, `... the file on disk is named ../Store/real lessons/team-lessons.md` | identical: reported, but the name given is wrong (BUG-029) |
| J3 same, junction name typed `Lessons/team-lessons.md` | exit 1, same `../Store/...` name | identical (BUG-029) |
| J4 same, `lessons/TEAM-L~1.MD` | exit 1, same `../Store/...` name | identical (BUG-029) |
| J5 in-repo junction `lessons` → `DEEP\REAL` (disk `deep\Real`), exact | exit 1, `... named deep/Real/team-lessons.md` | exit 0 |
| J6 same, `lessons/Team-Lessons.md` | exit 1, `... named deep/Real/team-lessons.md` | identical (BUG-029) |
| J7 `lessons/alias.md` is a file symlink to `TEAM-LESSONS.MD`, committed, exact | exit 1, false spelling line | exit 1, `changed on branch "main"` (the documented symlink limit, `docs/LIMITATIONS.md:48-49`) |
| J8 same, `lessons/ALIAS.md` | exit 1, `... named lessons/team-lessons.md` | identical (reported) |
| J9 junction `o` → `..\OUTER DIR`, config `o/x/lessons/team-lessons.md` | exit 1, false spelling line | exit 0 |
| J10 same, middle part `o/X/...` | exit 1, `... named ../Outer Dir/x/lessons/team-lessons.md` | identical (BUG-029) |

**Odd names and folders.**

| Try | Before | After |
| --- | --- | --- |
| U1 `lessons/équipe.md` exact / U2 `lessons/ÉQUIPE.md` | exit 0 / exit 1, `... named lessons/équipe.md` | identical |
| U3 NFD config, NFC file on NTFS | the file does not exist under that name, so spelling has nothing to check | identical |
| C1 case-sensitive folder holding both `team-lessons.md` and `TEAM-LESSONS.md`, config names the upper one / C2 `LESSONS/TEAM-LESSONS.md` | exit 0 / exit 1, `... named lessons/TEAM-LESSONS.md` | identical |
| F trailing dot or space in the file or folder part (`lessons/team-lessons.md.` etc.) | exit 0, `0 lessons` (names no file; documented, `docs/LIMITATIONS.md:50-52`) | identical |
| D device names in `copies` (`NUL`, `COM1`, `lessons/CON`, `lessons/nul.md`) | exit 0 (no file) | identical |
| E1-E3 `icacls /deny <me>:(RD)` on `lessons` or on a copy's parent | exit 0 / reported / exit 0 | identical. The deny was **not enforced** in this session: `r7b.mjs` shows `readdirSync` still lists the folder under `DENY(RD)`, `(OI)(CI)(RD)` and `(RX)`. So these rows prove nothing (BUG-030). |

**Linux and macOS by code-read.** On a case-sensitive Linux disk, `existsSync` (`:68`) passes only when the exact bytes exist. The listing then holds that exact name, so `:70` can never fire. The listing approach cannot misfire on ordinary Linux, and Unicode normalization is no issue there, because a config in NFC and a file in NFD are simply different names. Two cases differ:
- On a case-insensitive Linux folder (ext4 `casefold`, CIFS, WSL drvfs), `:70` now reports a case variant. That is the right verdict, because git compares names exactly. But the message's "actual" name comes from glibc `realpath(3)` (`:71`), which resolves links and keeps the typed case. The line would then read `Lessons/x.md: the file on disk is named Lessons/x.md`. This is part of BUG-029.
- On macOS, git defaults to `core.precomposeunicode=true` and sees NFC. A file stored in NFD on APFS, named in NFC in the config, passes `existsSync`, misses the listing, and is reported. That fails closed. `df4a651` behaves the same, because `realpath(3)` on macOS also gives the stored name. macOS is listed as untested (`docs/LIMITATIONS.md:69-70`), so I note this and do not grade it.

**Overfitting.** `grep -nE "L-[0-9]{2}|LH-[0-9]|P-evaluator|example\.(com|org)|none-really|FilterBar|20689e1|Team-Lessons|Équipe|tidy|Web|Café|Skip the tests|TEAM-L|\$DATA|decode bug|BUG-0|STORE|REAL LESSONS|Store" kit/bin/check-lessons.mjs` finds one hit, `:132`, the comment example `Lessons/Team-Lessons.md` (unchanged since round 5). `ovf.mjs` gives the same result as round 6: dev L-09 and L-10 on the rule's wording, and holdout LH-03 with 1 window, still unconfirmed for the reason given in round 6. `1fb454c` adds no string to the check.

## Commit messages and ADR against the code

| Claim | Where | Verdict |
| --- | --- | --- |
| "6718e17 compared realpathSync with realpathSync.native. The JS realpath throws on a \?\ root" | `1fb454c` | True: before rows of BUG-026. Cosmetic: the prefix is `\\?\`. |
| "it keeps a link's stored target, so a junction whose target was typed in other case read as a misspelling" | `1fb454c` | True: before rows L4, J1, J5, J9. |
| "Each part of a configured path is now looked up in its folder's readdirSync listing" | `1fb454c` | True: `:69-70`. |
| "New tests: a clean repo through a \?\ root passes, and a register under a junction to an upper-case target passes" | `1fb454c` | True: `:806-818`, both pass. |
| "the case-variant and 8.3 tests still fail as before" (the check still fails those configs) | `1fb454c` | True: tests at `:576` and `:780` pass, and `r7a.mjs` agrees. |
| Code comment: "Each part is looked up in its folder's listing." | `kit/bin/check-lessons.mjs:63-64` | True. |
| "no ref names a commit (`git rev-list --all`; or the folder is not a git repository), the check passes" | ADR 0003:31-33 | True: `:168`; E8 exits 1 because `refs/stash` counts. |
| "A commit that only the reflog or `FETCH_HEAD` still holds does not count; that state is local only." | ADR 0003:34-35 | True: E2 and E3 unborn exit 0. The dropped clause was the one E2 contradicted. |
| "On Linux it names a different file, so the check finds no register and prints `0 lessons`" | `docs/LIMITATIONS.md:55-56` (not changed this round) | True on case-sensitive Linux disks. It says nothing about case-insensitive Linux folders, where the check now reports the variant (BUG-029 note). |

## Bugs

### BUG-029: [Minor] The spelling message names a link's target, not the name to put in the config
**Kind:** friction. Not a regression: `df4a651` gives the same lines, and the message has come from `realpathSync.native` since `6718e17`. It fails closed. It needs a misspelled part on a path that runs through a junction or symlink.
**Where:** `kit/bin/check-lessons.mjs:71`. `relative(realpathSync.native(root), realpathSync.native(join(root, file)))` follows the link, so "actual" is where the target lives, not the name in the repo. On Linux, `realpath(3)` keeps the typed case, so on a case-insensitive folder "actual" equals the misspelled name (code-read).
**Expected:** R1.7 and BUG-003's rule: the line names the file's own name, which here is `lessons/team-lessons.md`.
**Actual:** J2: `lessons/TEAM-LESSONS.md: the file on disk is named ../Store/real lessons/team-lessons.md. Use that exact name in .lessons-register.json, or rename the file: git compares names exactly.` If the user follows the advice, the loader rejects the path as outside the repository (`:56`). J6 gives `deep/Real/team-lessons.md`, a different git path. J3, J4 and J10 are alike.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r7a.mjs` (rows J2-J4, J6, J10). By hand in cmd: in a repo with the register committed, move `lessons` to `..\Store\real lessons`, run `mklink /J lessons "..\Store\real lessons"`, set `{"lessonsPath":"lessons/TEAM-LESSONS.md"}`, then `node C:/Users/User/Desktop/lessons-register/kit/bin/check-lessons.mjs .`
**Fix suggestion:** Build the name from the listings that `:70` already reads. For each part, keep it if the listing holds it. Otherwise take the listing entry that equals it ignoring case, or, for an 8.3 name, `basename(realpathSync.native(join(root, ...parts.slice(0, i + 1))))`. Add a test with a case variant under a junction.

### BUG-030: [Nit] A folder on the path that can be traversed but not listed gives a raw `EACCES` line (code-read, unconfirmed)
**Kind:** regression from `1fb454c`, by code-read. It fails closed. `df4a651` needed only `lstat` and `realpath`, which need search permission, not read.
**Where:** `kit/bin/check-lessons.mjs:70`, `readdirSync(...)`. The error reaches the user through the catch at `:208-209`.
**Expected:** R1.1: one line that says what is wrong, or a pass when nothing is.
**Actual (by code-read):** on Linux, with `lessons` at mode `0311` (or a Windows ACL that denies List Folder), `existsSync` at `:68` is true and `readdirSync` throws. The check exits 1 with `EACCES: permission denied, scandir '<root>/lessons'` even on an untouched `main`.
**Repro:** not reproduced. On this machine a `DENY` ACE for my own SID did not stop listing (`node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\5970c61c-0d97-4262-8133-e4aaf2ce58fa\scratchpad\r7b.mjs`), and WSL has no Node. On Linux: `mkdir -p r/lessons && cp <register> r/lessons/ && chmod 311 r/lessons`, set up git, then `node kit/bin/check-lessons.mjs r`.
**Fix suggestion:** Very rare, because git itself warns on such folders. Either accept it and add one line to `docs/LIMITATIONS.md`, or wrap the listing so it says `<file>: cannot list <folder> (EACCES).`, as `read` does at `:30`.

## Proposed cases

None are written. This round may change only the report. BUG-029 and BUG-030 cannot be JSONL cases: the runner cannot make junctions or set permissions. Earlier proposals stand: P-evaluator-01 to 09 in `evals/proposed/2026-12-01-evaluator.jsonl`, and round 5's P-evaluator-10 suggestion.

## Outside the sprint (not graded)

- Round 6's notes stand: U+2028 and NEL inside a line (spec 06); 49 `lessons-eval-*` folders in `%TEMP%` from earlier sessions; two 2026-10-16 `%TEMP%\qa-*` folders not from this work; `HANDOFF.md` and `NEXT_SESSION.md` still due at `/repo-handoff`, with BUG-024's correction.
