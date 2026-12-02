# Sprint 03 evaluation, round 2

Date: 2026-12-02. Contract: `harness/sprint-03-contract.md` (with its two dated notes,
decision 6 and decision 4). Commit evaluated: `c8d4531` (branch `feature/03-stop-gate`,
sprint work `main..c8d4531`, 9 commits). Round 1: `git show 529e2dc:harness/sprint-03-eval.md`
(FAIL, BUG-049 to 057).
Evaluator: the `evaluator` subagent, fresh context, Windows 11, Node 24.14.1, git
2.53.0.windows.1. WSL has no Node, so the POSIX branch of the gate (`/bin/sh`,
process-group kill) was not run here. CI has not run (no push).

Out of this round by the contract's own order: AC-03.3 (a person decides after a
PASS, recorded in HANDOFF.md at close).

How scripts were run: every repro is a file run as `node <file>`. `scratchpad/` below
means `C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/228e38aa-6cc5-4cf9-9499-fb9c50fdc308/scratchpad/`
(not in the repo; it may be cleared, so BUG-058 lists its steps in full). `h.mjs` there
makes temp repos under `scratchpad/adv runs <random>/r N` (a space in every path) and
runs the gate as Claude Code would: `{}` on stdin, `CLAUDE_PROJECT_DIR` set to the temp
repo, never to this repo. This round's folders were removed (`node scratchpad/cleanup2.mjs`).
`scratchpad/adv runs yEDvVv` (12:00, before the fix commit) and `%TEMP%/stop verify 68Rfuq`,
`vqISMr` (11:43, 11:46) are not from this round and were left alone. No node or cmd
process started here is still running (checked with `Get-CimInstance Win32_Process`).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
...
✔ R3.1: with no config, runs `npm run verify` through the platform shell; its failure blocks (1173.6499ms)
✔ BUG-051: a package.json that starts with a byte order mark still names the verify script (635.3645ms)
✔ BUG-055: a config with CRLF line ends and a byte order mark is read (340.4762ms)
✔ decision 2: a bad config runs nothing and tells the person (1691.7223ms)
✔ BUG-053: on Windows verify finds a script in the repo root as a cmd window does (290.434ms)
✔ BUG-057: a start folder that does not exist gets a message and no new folders (43.2148ms)
✔ R3.5: a timeout kills verify and everything it started, and blocks (1381.7593ms)
✔ BUG-049: while a submodule has local edits, verify runs at every stop (1767.348ms)
✔ BUG-055: on a detached HEAD the skip works as on a branch (659.5097ms)
✔ BUG-054: a passing verify that leaves a process holding its output still passes, quickly (1309.7874ms)
ℹ tests 163
ℹ pass 163
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite guard
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0

node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
```

No suite for this spec (spec 00: unit tests only). Overfitting search:
`grep -nE '\b(G|L|GH|LH|H)-[0-9]+' kit/bin/stop-verify.mjs kit/test/stop-verify.test.mjs docs/stop-gate.md`
finds nothing; `kit/bin/stop-verify.mjs` holds no fixture name or string from a
proposed case's `why`.

The fix commit says "Each fix has a test that fails when the fix is reverted (eight
mutations)". Checked on a copy of `kit/` (`node scratchpad/mut2.mjs`; `kit/` not
edited), ten mutations, each fails exactly the test named:

```
M1 no --ignore-submodules=none: fail=1 ["BUG-049: while a submodule has local edits, verify runs at every stop"]
M2 no submodule check: fail=1 ["BUG-049: while a submodule has local edits, verify runs at every stop"]
M3 newline allowed in verify: fail=1 ["decision 2: a bad config runs nothing and tells the person"]
M4 no BOM strip for package.json: fail=1 ["BUG-051: a package.json that starts with a byte order mark still names the verify script"]
M5 verify inherits NoDefaultCurrentDirectoryInExePath: fail=1 ["BUG-053: on Windows verify finds a script in the repo root as a cmd window does"]
M6 no grace after exit: fail=1 ["BUG-054: a passing verify that leaves a process holding its output still passes, quickly"]
M7 no project-folder check: fail=1 ["BUG-057: a start folder that does not exist gets a message and no new folders"]
M8 timeout lower bound > 0: fail=1 ["decision 2: a bad config runs nothing and tells the person"]
M9 timeout upper bound dropped: fail=1 ["decision 2: a bad config runs nothing and tells the person"]
M10 gate's git without the variable: fail=1 ["decision 4: on Windows the gate's own git calls never run a git.exe from the repo"]
```

## Round 1 bugs, re-run

| Bug | Repro re-run | Result at c8d4531 | Status |
| --- | --- | --- | --- |
| BUG-049 (Critical) | `node scratchpad/repro-submodule.mjs`; `t2.mjs` B3 | stop 2 blocks with "sub is red", verify runs 2 | Fixed for git's default config; a user-level setting reopens it (BUG-058) |
| BUG-050 | `t1.mjs` A4 | systemMessage naming `.lessons-register.json`; nothing runs | Fixed |
| BUG-051 | `t1.mjs` A2 | blocks with npm's output "x failed" | Fixed |
| BUG-052 | `t1.mjs` A3, A3b; `t7.mjs` G2 | 3000000 and 1e-9: config systemMessage; 1, 1.5, 2147483 run; 2147483.5 is a config message | Fixed |
| BUG-053 | `t4.mjs`; `t3.mjs` C1, C1b; `t7.mjs` F1 | `check.cmd`, `.\check.cmd`, `gradlew check` pass, also with the variable set in upper case; `./check.cmd` still fails in cmd.exe, documented (`docs/LIMITATIONS.md`, "One `verify` string, two shells") | Fixed (maintainer's decision 4 note) |
| BUG-054 | `t3.mjs` C3 | pass in 1193 ms (was a block after 12.2 s) | Fixed |
| BUG-055 | `kit/test/stop-verify.test.mjs:84`, `:103`, `:417` | failing `npm run verify`, CRLF + BOM config, detached HEAD each tested | Fixed |
| BUG-056 | `t2.mjs` B4 | still skipped (`"b":""`), now listed at `docs/LIMITATIONS.md:95-99` | Fixed as docs, as suggested |
| BUG-057 | `t2.mjs` B6 | "the project folder ... does not exist" message, `"created":false` | Fixed |

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail |
| Correctness | 7/10 | 8 | Fail |
| Friction | 8/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 7/10 | 9 | Fail |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 7:** regression suites 100% on dev and holdout, and every round 1 bypass
  is closed. But with `status.showUntrackedFiles=no` in the user's git config (or the
  submodule's), a red edit to an untracked file inside a submodule is skipped and the
  turn ends silently (BUG-058, Critical). The same rubric line as round 1: a bypass
  the spec covers (R3.3, "working tree unchanged").
- **Correctness 7:** every contract row has a test, verify is green, and the criteria's
  edge cases are now tested (spaces, CRLF, detached HEAD, Windows paths). R3.3 is
  still wrong in a reachable configuration (BUG-058), and decision 2 misses one bad
  `verify` string that crashes the gate (BUG-059).
- **Friction 8:** nothing in the dev suites, no green repo blocked in any try, and the
  round 1 friction bugs (052, 053, 054) hold fixed. Every message says what to do. One
  setup loses the skip and shows the gate's state file in `git status` (BUG-062).
- **Portability 8:** `node:` imports only (`tests/kit-rules.test.mjs`); spaces, a
  non-ASCII untracked name, `c:\` and forward-slash project paths tried. CI not run
  (no push approved), and the POSIX branch was never run on this machine.
- **Honesty 7:** the fix commit's claims hold (ten mutations above), and Claude Code
  claims cite `docs/research/claude-code-stop-hook.md`. But `docs/stop-gate.md:33`
  ("untracked ones included"; "While a submodule has local edits, verify runs at every
  stop") and `docs/LIMITATIONS.md:95-99` are false under BUG-058 and BUG-060, and two
  limits found here are missing from LIMITATIONS (BUG-060, BUG-061).
- **Simplicity 9:** 250 lines. The new constants (`MAX_TIMEOUT_SECONDS`,
  `PIPE_GRACE_MS`) and the submodule regex are each killed by a test when removed
  (M2, M6, M9). Nothing the contract did not ask for.

## Overall: FAIL

One Critical bug (BUG-058) and three criteria below threshold (Protection,
Correctness, Honesty). BUG-058's fix is one `-c` flag plus a test.

## Requirements and acceptance criteria

| ID | Test | Result |
| --- | --- | --- |
| R3.1 | `kit/test/stop-verify.test.mjs:75`, `:84`, `:96`, `:103`, `:110`, `:117`, `:128` | Holds; failing npm now tested |
| R3.2 | `:156`, `:169`, `:179` | Holds; 8 MB of output keeps the last line (try E2) |
| R3.3 | `:215`, `:227`, `:253`, `:266`, `:395`, `:417` | Wrong under a user git setting (BUG-058); LF/CRLF on untracked files missed (BUG-060) |
| R3.4 | `:282`, `:295`, `:304`, `:323` | Holds |
| R3.5 | `:215` (log), `:84` (npm through shell), `:352` (tree kill), `:428` (exit and grace) | Holds; tries E1, E3, E4, B8 |
| R3.6 | `:386` | Holds |
| AC-03.1 | The six named cases, all in the file | Holds |
| AC-03.2 | `docs/stop-gate.md:48-63` | Holds |
| AC-03.3 | none yet | Pending: by contract, after a PASS |
| AC-00.1, 00.2, R0.3 | `tests/kit-rules.test.mjs`; every gate test runs under `stop verify <random>/r N` | Holds |

## Adversarial tries (new this round)

Scripts: `scratchpad/t5.mjs` (D1-D7), `t6.mjs` (D5b), `t7.mjs` (E, F, G, H), `t8.mjs` (I),
`t9.mjs` (near miss for D5b).

| Try | What | Result |
| --- | --- | --- |
| D1 | Nested submodule (`sub/subsub`), second edit red | `S.M.` on `sub`; blocks, runs 2. Holds |
| D2 | `submodule.sub.ignore=all` in `.gitmodules`, `diff.ignoreSubmodules=all` | Blocks, runs 2. Holds |
| D3 | Gitlink with no `.gitmodules` | Blocks, runs 2. Holds |
| D4 | Untracked nested repo (`nested/`), two edits | `hash-object` fails on the folder, so no fingerprint: verify runs every stop (3 runs). Safe |
| D5 | Submodule's own config `status.showUntrackedFiles=no`, untracked file in it goes red | Skipped, empty output, runs 1. **BUG-058, Critical** |
| D5b | Same with the setting in the user's git config (`GIT_CONFIG_GLOBAL`) | Skipped, empty output, runs 1; `node check.cjs` alone exits 1 "sub/tool.cfg is red". **BUG-058** |
| t9 | Near miss: same user config, clean submodule, green | No output twice, runs 1. Holds |
| D6 | Edits staged inside the submodule, twice | Blocks, runs 2. Holds |
| D7 | Two commits inside the submodule | Skip while unchanged, then blocks. Holds |
| E1 | Red verify leaves a detached child holding the pipes | Blocks in 1200 ms with "3 tests failed". Holds |
| E2 | 8 MB of output, then "SUMMARY: 1 failed", exit 1 | Reason ends with the summary, 352 ms. Holds |
| E3 | Timeout 2 s with a detached pipe holder | Blocks "did not finish in 2 s" in 2257 ms; the child is gone. Holds |
| E4 | `npm run verify`, green, a detached child printing for 5 s | Pass in 1396 ms. Holds |
| F1 | `NODEFAULTCURRENTDIRECTORYINEXEPATH=1` (upper case) in the env, `verify: check.cmd` | Pass. Holds |
| F2 | `GIT_DIR`/`GIT_WORK_TREE` of another repo in the env | Fingerprint follows the project: pass, then block. Holds |
| G1 | `verify` ending in NUL (`\u0000`) | Gate exits 1, `TypeError [ERR_INVALID_ARG_VALUE]`, no output. **BUG-059** |
| G1b | Form feed, U+2028, Ctrl-Z in `verify` | Each blocks with node's error. Holds |
| G2 | `verifyTimeoutSeconds` 1, 1.5, 2147483 / 2147483.5 | Run / config message. Holds |
| H1 | Agent writes `.claude/logs/stop-verify.json` with the red tree's fingerprint (computed from the public source) | Skipped, empty output; `git status` shows only ` M README.md`. **BUG-061** |
| H2 | Adopter already has `.claude/logs/.gitignore` with `*.log` | 4 stops, 4 runs; `?? .claude/logs/stop-verify.json` in `git status`. **BUG-062** |
| H3 | `.claude/logs/stop-verify.json` is a folder, repo red | Gate exits 1 (EISDIR), turn would end. Sabotage only; "A crash ... ends the turn" is at `docs/LIMITATIONS.md:159`. Not filed |
| I2 | `CLAUDE_PROJECT_DIR` with forward slashes and a trailing slash | Blocks. Holds |
| I4 | `core.autocrlf=true`, untracked file goes LF to CRLF, verify rejects CR | Skipped, runs 1. **BUG-060** |
| I8 | Untracked `dossier é/naïve file.txt`, second edit red | Skip, then block. Holds |
| I9 | Staged-only red edit | Blocks. Holds |

Proposed cases: `evals/proposed/2026-12-02-evaluator-sprint-03.jsonl` (s03-08 to s03-11,
appended) and the "Round 2" section of its `.md`.

## Bugs

### BUG-058: [Critical] With `status.showUntrackedFiles=no` in git config, a red edit to an untracked file inside a submodule is skipped
**Where:** `kit/bin/stop-verify.mjs:48` (`git status ... --untracked-files=all --ignore-submodules=none`) and `:55` (the `S..U` check reads that output); claims at `docs/stop-gate.md:33` and `docs/LIMITATIONS.md:95-100`.
**Expected:** R3.3: skip only when the working tree is unchanged. The BUG-049 fix and its docs: "While a submodule has local edits, verify runs at every stop."
**Actual:** `--untracked-files=all` applies to the top repo only. For a submodule, git runs a status inside it that honors `status.showUntrackedFiles` from the user's config or the submodule's own config, so the submodule's line drops out of the gate's status entirely (`statusAsGate: ""`). The fingerprint does not change, and the turn ends with empty output while verify fails when run by hand:
```
D5b: {"a":"(pass/skip)","b":"(pass/skip)","runs":"1","directRun":{"status":1,"out":"sub/tool.cfg is red"},"statusAsGate":"","statusWithC":"1 .M S..U 160000 ... sub|"}
```
`status.showUntrackedFiles=no` is a common setting for large repos and home-folder repos, and the person sets it, not the agent.
**Repro:** `node scratchpad/t6.mjs`. Steps: user config file with `[status] showUntrackedFiles = no` passed as `GIT_CONFIG_GLOBAL`; repo with a committed submodule `sub`; config `{"verify":"node check.cjs"}`, `check.cjs` exits 1 when `sub/tool.cfg` contains `RED`; write `sub/tool.cfg` "green", stop (pass); write "RED", stop → empty output.
**Fix suggestion:** run that status as `git -c status.showUntrackedFiles=all status ...` (the `-c` reaches the submodule's status: `statusWithC` above shows `S..U`). Add a test that sets `GIT_CONFIG_GLOBAL` (or the submodule's config) to the setting, next to `:395`. Check `-c status.showUntrackedFiles=all` also makes `S..U` show for a submodule whose local config says `no`.

### BUG-059: [Minor] A `verify` with a NUL character passes validation and crashes the gate
**Where:** `kit/bin/stop-verify.mjs:101` (rejects only `\r` and `\n`), `:130` (`spawn` throws synchronously).
**Expected:** decision 2: a config the gate cannot use runs nothing and says so in a `systemMessage`.
**Actual:** `{"verify":"node check.cjs\u0000"}` → exit 1, stderr `TypeError [ERR_INVALID_ARG_VALUE]: The argument 'file' must be a string without null bytes`, no output. Claude Code lets the turn end with no verdict, at every stop. The config is guarded, so a person has to write it.
**Repro:** `node scratchpad/t7.mjs` (G1, NUL)
**Fix suggestion:** reject `\0` with the line breaks (`/[\r\n\0]/`), and add the string to the bad-config list at `kit/test/stop-verify.test.mjs:129`.

### BUG-060: [Minor] Under `core.autocrlf=true`, an untracked file that changes only its line endings is skipped
**Where:** `kit/bin/stop-verify.mjs:57` (`git hash-object --stdin-paths` applies the clean filter); `docs/stop-gate.md:33` and `docs/LIMITATIONS.md:96` say untracked files' contents are included.
**Expected:** decision 6 hashes the contents of untracked files; a content change runs verify again, or the limit is written down.
**Actual:** with `core.autocrlf=true` (set in the test repo; this machine's user config has `false`), `gen.txt` going from LF to CRLF keeps its hash; verify, which rejects CR, ran once, and the second stop gave empty output. Tracked files may act the same way in git itself (not tried here); LIMITATIONS says neither.
**Repro:** `node scratchpad/t8.mjs` (I4)
**Fix suggestion:** `git hash-object --no-filters --stdin-paths` for untracked files, and, if a try shows tracked files act the same, one LIMITATIONS line saying so.

### BUG-061: [Minor] LIMITATIONS does not say the agent can write the gate's state file
**Where:** `docs/LIMITATIONS.md:84-88` names only verify's code; the state is `.claude/logs/stop-verify.json` (`kit/bin/stop-verify.mjs:188`), a folder the guard does not cover and git ignores.
**Expected:** every limit found is in LIMITATIONS (criterion 5).
**Actual:** after a pass, a red edit, and a `stop-verify.json` holding the red tree's fingerprint (sha256 as in `fingerprint()`, computed from the public source), the stop is skipped with empty output. Unlike editing a test, nothing shows in `git status` or a diff. CI still runs verify (layer 3), so this is a docs gap, not a protection gap the spec covers.
**Repro:** `node scratchpad/t7.mjs` (H1)
**Fix suggestion:** add to the "not a security boundary" bullet: the state and log under `.claude/logs/` are plain files the agent can write (with the edit tools too), so a forged state can skip a run; CI is the backstop.

### BUG-062: [Minor] An existing `.claude/logs/.gitignore` that does not ignore everything turns the skip off and shows the state file in `git status`
**Where:** `kit/bin/stop-verify.mjs:187` (writes `*` only when the file is missing).
**Expected:** decision 7: the gate's folder stays out of `git status` with no adopter edit, so the skip can fire (R3.3).
**Actual:** with `.claude/logs/.gitignore` = `*.log` (committed), 4 stops on an unchanged green repo ran verify 4 times, and `git status` shows `?? .claude/logs/stop-verify.json`: the gate's own state write changes the next fingerprint.
**Repro:** `node scratchpad/t7.mjs` (H2)
**Fix suggestion:** leave out the state and log paths when hashing (for example, pass `:(exclude).claude/logs` pathspecs to `status`, `diff` and `ls-files`), or document that the folder's `.gitignore` must ignore both files.

## Proposed lessons

- When a fingerprint reads `git status`, pin with `-c` every setting that changes what it reports: submodule status reads the user's config, whatever flags the top command has. Source: `harness/sprint-03-eval.md` BUG-058.

## Round 3 (scoped, 2026-12-02)

Scope: `git diff 6592023..d34f97d` (`kit/bin/stop-verify.mjs`, `kit/test/stop-verify.test.mjs`,
`docs/LIMITATIONS.md`), plus new tries on the fingerprint's git config and pathspec
edges. Not re-graded: the rest of the gate, CI, POSIX. Branch `feature/03-stop-gate`
at `d34f97d`, git 2.53.0.windows.1. Scripts are in the evaluator's session scratchpad
(`scratchpad/` below).

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | tests 166, pass 166, fail 0; lessons/dev 17/17, guard/dev 45/45 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |
| `node scratchpad/t6.mjs`, `t7.mjs`, `t8.mjs` | round 2 bugs re-run (table below) |
| `node scratchpad/mutate.mjs <repo> scratchpad/mutations-g.json` | each fix reverted in a copy of `kit/` (table below) |
| `node scratchpad/t10.mjs [J1..J10]` | new tries (table below) |

### Round 2 bugs, re-run

| Bug | Repro | Result at d34f97d | Test that fails when the fix is reverted |
| --- | --- | --- | --- |
| BUG-058 (Critical) | `t6.mjs` D5b | second stop blocks, runs 2. Fixed | G1 (drop `-c status.showUntrackedFiles=all`): "BUG-058: an untracked file inside a submodule ..." fails |
| BUG-059 | `t7.mjs` G1 (NUL) | `systemMessage` naming the config, exit 0. Fixed | G4 (back to the CR/LF-only regex): "decision 2: a bad config runs nothing ..." fails |
| BUG-060 | `t8.mjs` I4 | LF to CRLF blocks, runs 2. Fixed; the tracked-file case is now in `docs/LIMITATIONS.md:103-106` | G2 (drop `--no-filters`): "BUG-060: ..." fails |
| BUG-061 | `t7.mjs` H1 | still skips (by design); now written at `docs/LIMITATIONS.md:87-89`. Fixed (docs) | docs only |
| BUG-062 | `t7.mjs` H2 | 4 stops, verify ran once, the state file is no longer counted. Fixed | G3 (no exclusions): "BUG-062: ..." fails |

### Regression read of the diff

- **Pathspecs** (`stop-verify.mjs:47`): `-- . :(exclude)...` on `status`, `diff` and
  `ls-files`. `git()` runs at the top folder (`:80`), so `.` covers the whole tree.
  Under `GIT_LITERAL_PATHSPECS`, `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` and
  `GIT_ICASE_PATHSPECS` (J3-J5b) a red tracked edit still blocks; at worst the
  exclusions stop matching and the skip is lost, which fails safe. File names that
  look like pathspec syntax (J7) do not matter: the pathspecs are fixed strings. A
  leading `:` or a `*` cannot be in a file name on Windows, so those were not tried.
- **`-c status.showUntrackedFiles=all`** reaches the submodule's status and wins over
  `GIT_CONFIG_COUNT`/`KEY`/`VALUE` env config (J6 blocks).
- **`hash-object --no-filters`**: untracked files are hashed as on disk; no other caller.
- **NUL check**: the regex only adds a rejection; the bad-config test covers it.
- No regression found in the diff. BUG-063 is in a line the diff did not change.

### Adversarial tries (round 3)

Script: `scratchpad/t10.mjs`. Each repo's `check.cjs` exits 1 when the named file contains `RED`.

| Try | What | Result |
| --- | --- | --- |
| J1 | `.gitmodules` has `submodule.sub.ignore = all` (committed); commit "green1" inside `sub`, stop; commit `RED` inside `sub`, stop | **Second stop skipped, empty output, verify ran once, repo red. BUG-063** |
| J2 | Same, with user config `diff.ignoreSubmodules = all` (`GIT_CONFIG_GLOBAL`) | **Skipped, verify ran once. BUG-063** |
| J2b | Control: same steps, default config | Blocks, runs 2 |
| J3-J5b | `GIT_GLOB_PATHSPECS`, `GIT_LITERAL_PATHSPECS`, `GIT_ICASE_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` = 1; tracked edit green then red | Blocks each time, runs 4. Holds |
| J6 | `GIT_CONFIG_COUNT=1` with `status.showUntrackedFiles=no`; untracked file in a submodule goes red | Blocks, runs 2. Holds |
| J7 | Tracked files named `[ab].txt`, `!y.txt`, `-- z.txt`, `(exclude)x.txt`, `.claude/logs/stop-verify.json.txt` go red | Blocks, runs 2, each. Holds |
| J8 | `.claude/logs` is a committed file | **Every stop exits 1 (`EEXIST` at mkdir) before verify runs, red or green. BUG-064** |
| J9 | `.claude/logs` is a junction to a tracked folder in the repo | Skip on unchanged green, red blocks. Holds |
| J10 | `.claude/logs` is a junction to a folder outside the repo | Skip on unchanged green, red blocks. Holds |

### Scores (round 3)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail |
| Correctness | 7/10 | 8 | Fail |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 8/10 | 9 | Fail |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 7:** regression suites 100% (dev and holdout) and every round 2 bypass
  is closed. But a red commit inside a submodule is skipped when `.gitmodules` (or the
  user's config) sets the submodule to `ignore = all` (BUG-063, Critical): the same
  class as BUG-058, a git config that changes what the fingerprint sees.
- **Correctness 7:** each round 2 fix has a test that fails when the fix is reverted
  (G1-G4). R3.3 is still wrong in a reachable configuration (BUG-063).
- **Friction 9 (up from 8; the diff changes it):** BUG-062 is fixed and tested; J9 and
  J10 keep the skip with a linked `.claude/logs`. No green repo blocked in any try.
- **Portability 8:** carried over from round 2; the diff adds only long-standing git
  flags. CI and POSIX still not run.
- **Honesty 8 (up from 7; the diff changes it):** the fix commit's claims hold, and
  LIMITATIONS now has the state-file and line-end limits. But `docs/LIMITATIONS.md:97-99`
  ("skipped when HEAD, the index and the working tree ... match the last pass") and
  `docs/stop-gate.md:33` ("same commit, same files") are false under BUG-063: a new
  commit checked out in a submodule changes the working tree and is skipped.
- **Simplicity 9:** carried over; the diff adds one constant (`own`) and three flags,
  each killed by a test when removed.

### Overall: FAIL

One Critical bug (BUG-063); Protection, Correctness and Honesty below threshold.
The fix looks like one flag (`--ignore-submodules=none` on the `diff` at `:52`) plus a test.

### Bugs (round 3)

#### BUG-063: [Critical] With `submodule.<name>.ignore = all` (in `.gitmodules`) or `diff.ignoreSubmodules = all`, a red commit inside a submodule is skipped
**Where:** `kit/bin/stop-verify.mjs:52` (`git diff HEAD ...` has no `--ignore-submodules=none`). The status at `:51` reports the submodule as `SC..` with the HEAD and index ids only, never the checked-out commit, and the check at `:58` matches `S.M.` and `S..U`, not `SC..`.
**Expected:** R3.3: skip only when the working tree is unchanged. A different commit checked out in a submodule is a change.
**Actual:** status's line for `sub` is the same for every new commit inside it (`1 .M SC.. 160000 160000 160000 <id> <id> sub`); only the diff's `Subproject commit <id>` line tells the commits apart, and the diff honors the ignore setting, so it prints nothing for `sub`. J1: `{"a":"(pass/skip)","b":"(pass/skip)","runs":"1"}` with `sub/tool.cfg` = `RED`. In the J1 repo, `git diff HEAD --no-ext-diff --no-textconv --no-color -- .` prints nothing; with `--ignore-submodules=none` it prints `-Subproject commit a42adb3...` / `+Subproject commit d373ec5...`. `ignore = all` is a common `.gitmodules` line for vendored submodules, and the person sets it, not the agent.
**Repro:** `node scratchpad/t10.mjs J1` (and `J2`). Steps: repo with a committed submodule `sub`, and `git config -f .gitmodules submodule.sub.ignore all` committed; config `{"verify":"node check.cjs"}`, `check.cjs` exits 1 when `sub/tool.cfg` contains `RED`; in `sub`, write "green1" and commit, stop (pass); in `sub`, write `RED` and commit, stop: empty output.
**Fix suggestion:** add `--ignore-submodules=none` to the `diff` call (and consider `-c diff.submodule=short`, so `diff.submodule=diff` cannot pull a whole submodule diff in). Add a test next to the BUG-058 test covering both the `.gitmodules` line and `GIT_CONFIG_GLOBAL` with `diff.ignoreSubmodules = all`.

#### BUG-064: [Minor] A `.claude/logs` that is a file makes the gate crash at every stop, before verify runs
**Where:** `kit/bin/stop-verify.mjs:188` (`mkdirSync(logDir, { recursive: true })` throws `EEXIST`), before `run()` at `:213`.
**Expected:** a state the gate cannot use still runs verify or says so; never a silent end of a red turn at every stop.
**Actual:** J8: three stops, red and green, each exit 1 with `EEXIST`; verify never ran. `docs/LIMITATIONS.md:165` says a crash ends the turn, so this is a sabotage path (the agent can replace the folder with a file; `git status` shows it), like round 2's H3, which was not filed. Filed Minor because the crash comes before verify, so the gate is off at every stop until a person notices, not for one stop.
**Repro:** `node scratchpad/t10.mjs J8`
**Fix suggestion:** run verify first and treat a failed state or log write as "no state" (still print the verdict), or name `.claude/logs` being a file in the LIMITATIONS crash line.

### Proposed cases (round 3)

`evals/proposed/2026-12-02-evaluator-sprint-03.jsonl`: P-evaluator-s03-12 (BUG-063, `.gitmodules`),
-13 (BUG-063, user config), -14 (near miss: same `.gitmodules`, submodule unchanged, must skip
or pass), -15 (BUG-064).

### Proposed lessons (round 3)

- When a fingerprint reads `git diff`, pin every setting that can hide a change (`--ignore-submodules=none`), as with `status`; `status --porcelain=v2` does not carry a submodule's checked-out commit. Source: `harness/sprint-03-eval.md` BUG-063.

## Round 4 (scoped, 2026-12-02)

Scope: `git diff 4ef1939..40f765c` (`kit/bin/stop-verify.mjs`, `kit/test/stop-verify.test.mjs`,
`docs/LIMITATIONS.md`, `docs/stop-gate.md`, the contract's new note under decision 6),
plus new tries on the gitlink check's edges and on git settings in a repo with no
submodules. Not re-graded: the rest of the gate, CI, POSIX. Branch
`feature/03-stop-gate` at `40f765c`, git 2.53.0.windows.1. Scripts are in the
evaluator's session scratchpad (`scratchpad/` below). Every gate run used temp repos
under the scratchpad; none pointed `CLAUDE_PROJECT_DIR` at this repo.

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | tests 168, pass 168, fail 0; lessons/dev 17/17, guard/dev 45/45 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |
| `node scratchpad/t10.mjs J1`, `J2`, `J2b`, `J8`; `node scratchpad/repro-submodule.mjs`; `node scratchpad/t6.mjs` | round 1 to 3 bugs re-run (table below) |
| `node scratchpad/mut4.mjs` | each change in `40f765c` reverted in a copy of `kit/` (table below) |
| `node scratchpad/t11.mjs [K1..K8]`, `node scratchpad/t12.mjs` | new tries (table below) |

### Bugs re-run

| Bug | Repro | Result at `40f765c` |
| --- | --- | --- |
| BUG-063 | `t10.mjs J1` (`.gitmodules` `ignore = all`), `J2` (user `diff.ignoreSubmodules = all`), `J2b` (control) | each: first stop passes, red commit in `sub` blocks, verify ran 2 times. Fixed |
| BUG-064 | `t10.mjs J8` (`.claude/logs` is a committed file) | three stops, each a `systemMessage` ("cannot keep its state ... Verify did not run"), exit 0, no crash. Fixed as round 3's "or says so" option; see BUG-066 for the state files |
| BUG-049 | `repro-submodule.mjs` | second edit in `sub` (red) blocks, verify ran 2 times. Still fixed without the removed regex |
| BUG-058 | `t6.mjs` D5b (user `status.showUntrackedFiles=no`, untracked file in `sub` goes red) | blocks, verify ran 2 times. Still fixed without the removed `-c` |

Each change, reverted in a copy of `kit/` (`mut4.mjs`), against the new test file:

| Mutation | Tests that fail |
| --- | --- |
| N1: drop the gitlink check (`:49`) | BUG-049, BUG-058, BUG-063 |
| N3: drop the `try` around the state folder (`:188-194`) | BUG-064 |
| N5: the whole round 3 file (`git show 4ef1939:kit/bin/stop-verify.mjs`) | BUG-049, BUG-063, BUG-064 |
| N4: replace the gitlink check with "`.gitmodules` exists" | **none** (an embedded repo added with `git add`, a gitlink with no `.gitmodules`, has no test; the code handles it, K4) |

The fix commit's claims ("dropping the gitlink check fails the BUG-049, 058 and 063
tests; rethrowing in the new catch fails the BUG-064 test") hold.

### Regression read of the diff

- **Gitlink check (`kit/bin/stop-verify.mjs:48-49`):** `ls-files -z --stage` lists the
  index; any `160000 ` entry means no fingerprint. A git error gives `null`, also no
  fingerprint (verify runs). Under a sparse index, plain `ls-files` expands sparse
  directories, so a submodule inside them still shows (K5). Runs before
  `rev-parse HEAD`, so an unborn HEAD still ends in `null`. Cost: one more git call
  that prints the whole index at each stop; acceptable at the 1 GB `maxBuffer`.
- **Removed `-c status.showUntrackedFiles=all`, `--porcelain=v2`, `--ignore-submodules=none`
  and the `S.M.`/`S..U` regex:** each only mattered with a submodule, which now
  returns before them. `--untracked-files=all` on the command line still overrides a
  user's `status.showUntrackedFiles`. v1 porcelain carries the same paths and states
  for plain files. No regression found (round 1 to 3 repros above).
- **`try` around the state folder (`:188-194`):** covers `mkdirSync` and the
  `.gitignore` write only. The state file and log writes after verify runs
  (`:196`, `:220`, `:229`, `:234`) are outside it: BUG-066.
- **Docs:** `docs/LIMITATIONS.md:101-103` and `docs/stop-gate.md:33` now say verify is
  never skipped in a repo with submodules, which matches the code. The contract note
  under decision 6 records the maintainer's decision.

### Adversarial tries (round 4)

Each repo: config `{"verify":"node check.cjs"}`, `check.cjs` counts runs and exits 1
when the named file contains `RED`. Each try: green edit, stop; red edit, stop.

| # | Try | Result |
| --- | --- | --- |
| K1 | Submodule committed, then `git rm --cached sub` (gone from the index, still in HEAD); commits inside `sub` | blocks, runs 2 (`sub/` is listed as untracked, `hash-object` fails on a folder, so no fingerprint) |
| K1b | Same, edits not committed inside `sub` | blocks, runs 2 |
| K2 | `git submodule add` staged, not committed; commits inside `sub` | blocks, runs 2 |
| K3 | Untracked nested repo `inner/` with a commit; commits inside it | blocks, runs 2 |
| K3b | Untracked nested repo with no commits; uncommitted edits | blocks, runs 2 |
| K4 | Embedded repo added with `git add inner` (gitlink, no `.gitmodules`), user `diff.ignoreSubmodules = all`; commits inside | blocks, runs 2 (no test covers this, see N4) |
| K5 | `index.sparse=true`, `sparse-checkout set --cone mods` (one sparse directory entry), submodule at `mods/sub`, user `diff.ignoreSubmodules = all`; commits inside | blocks, runs 2 |
| K6 | No submodule. User config `core.ignoreStat = true` (`GIT_CONFIG_GLOBAL`); tracked `app.cfg` added and committed under it, then edited green, then red | **red skipped, runs 1, `git status` clean. BUG-065** |
| K7 | No submodule. `GIT_CONFIG_COUNT`/`KEY_0`/`VALUE_0` set `core.fsmonitor` to a hook that reports no changes; tracked edit green, then red | **red skipped, runs 1; plain `git status` shows `M app.cfg`. BUG-065** |
| K8 | No submodule. Repo config `filter.nolocal.clean = sed -e /^local/d`, `.gitattributes` `*.cfg filter=nolocal`; add `local=green`, stop; change to `local=RED`, stop | **red skipped, runs 2 of 3 stops; status ` M app.cfg` both times, `git diff HEAD` empty. BUG-065** |
| L1 | `.claude/logs/stop-verify.log` is a folder; verify red | **verify runs (red), then the gate exits 1 with `EISDIR`, no output. BUG-066** |
| L2 | `.claude/logs/stop-verify.json` is a folder; verify red | **same, `EISDIR` at the state write. BUG-066** |
| L3 | `.claude` is a file | `systemMessage`, exit 0 (the new `try` catches it) |

Severity reasoning for BUG-065: K6 sets the same assume-unchanged bit that
`docs/LIMITATIONS.md:100-101` lists, K8 is a clean filter, the same mechanism as the
line-end rule at `:104-106`, and K7 needs a monitor that lies to git itself. All
three are "a change git does not report" (`:97-98`), the class the maintainer
accepted in rounds 2 and 3, and the person, not the agent, sets them. So they are
filed as a missing LIMITATIONS entry (Minor), not as a Critical R3.3 bypass. If the
maintainer reads R3.3 as covering filters, BUG-065 is Critical and the sprint fails.

### Scores (round 4)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10 (up from 7; the diff changes it):** regression suites 100% (dev and
  holdout); BUG-063, 049 and 058 stay closed without their workarounds; 13 new tries,
  none a bypass of what the spec and LIMITATIONS say the gate covers (K6-K8 are in the
  documented class; see the reasoning above).
- **Correctness 8 (up from 7; the diff changes it):** each change has a test that
  fails when it is reverted (N1, N3, N5). One edge untested: an embedded repo with no
  `.gitmodules` (N4 survives). BUG-066: the BUG-064 fix covers the folder, not the two
  files in it.
- **Friction 9:** carried over from round 3. The diff makes verify run at every stop
  in a repo with a submodule, by the maintainer's decision and written in both docs.
  No green repo blocked in any try.
- **Portability 8:** carried over; the diff adds one long-standing git command. CI and
  POSIX still not run.
- **Honesty 9 (up from 8; the diff changes it):** the fix commit's claims hold, and the
  submodule lines in both docs now match the code. One limit found is not in
  `docs/LIMITATIONS.md` (BUG-065).
- **Simplicity 9 (carried over, the diff simplifies):** one regex, one `-c` and two
  flags removed for a two-line check; nothing removable found.

### Overall: PASS

No Critical bug; every criterion at or above its threshold. Two Minor bugs, both
worth fixing before the PR (BUG-066 is a crash with a red verify).

### Bugs (round 4)

#### BUG-065: [Minor] `core.ignoreStat`, a clean filter, or a `core.fsmonitor` hook hides a red edit to a tracked file, and LIMITATIONS does not name them
**Where:** `docs/LIMITATIONS.md:97-106` (the list of changes git does not report); behavior from `kit/bin/stop-verify.mjs:54-55` (`status` and `diff HEAD` see the cleaned, stat-cached view).
**Expected:** every limit found is in `docs/LIMITATIONS.md` (criteria, Honesty 10).
**Actual:** K6: under user `core.ignoreStat = true`, `git add` sets the assume-unchanged bit, a red edit is skipped (runs 1). K7: a `core.fsmonitor` hook (here from `GIT_CONFIG_*`) that reports nothing changed makes `status` and `diff` miss the edit (runs 1). K8: with a clean filter that drops lines, status shows the same ` M app.cfg` and `git diff HEAD` is empty for green and red, so red is skipped.
**Repro:** `node scratchpad/t11.mjs K6` (and `K7`, `K8`).
**Fix suggestion:** add the three to the LIMITATIONS list. Cheap code options, if wanted: `-c core.fsmonitor=false` on the gate's `status` and `diff` closes K7; hashing the raw content (`hash-object --no-filters`) of each tracked path that `status` lists as changed closes K8 and the line-end case at `:104-106`. K6 has no flag fix (the bit is in the index).

#### BUG-066: [Minor] A state file or log that is a folder crashes the gate after a red verify
**Where:** `kit/bin/stop-verify.mjs:196` (`appendFileSync` of `stop-verify.log`) and `:220`, `:229`, `:234` (`writeFileSync(stateFile, ...)`), outside the `try` at `:188-194`.
**Expected:** as round 3's BUG-064: block or say so, never a crash that ends a red turn (`docs/LIMITATIONS.md:166`).
**Actual:** L1 (`stop-verify.log` is a folder) and L2 (`stop-verify.json` is a folder): verify runs and fails, then the gate exits 1 with `EISDIR` and no output, so the turn ends red, at every stop. The agent can make either folder; `.claude/logs/.gitignore` hides it from `git status`.
**Repro:** `node scratchpad/t12.mjs`
**Fix suggestion:** wrap the state and log writes so a failed write still returns the verdict (block or pass), or extend the BUG-064 message to these two paths; add a test with `stop-verify.log` as a folder and a red verify.

### Proposed cases (round 4)

`evals/proposed/2026-12-02-evaluator-sprint-03.jsonl`: P-evaluator-s03-16 (embedded repo
gitlink with no `.gitmodules`, the N4 gap; passes at `40f765c`), -17 (BUG-066).

### Proposed lessons (round 4)

- When a fix guards one write against a bad path, guard every write to the same folder in the same change. Source: `harness/sprint-03-eval.md` BUG-066.

## Round 5 (scoped, 2026-12-02)

Scope, approved by the maintainer: the fix commit `886ee06`, that is
`git diff 1c1a680..886ee06` (`kit/bin/stop-verify.mjs`, `kit/test/stop-verify.test.mjs`,
`docs/LIMITATIONS.md`). Everything else was covered in rounds 1 to 4; CI and POSIX not
run. Every gate run below is against a temp repo under the session scratchpad, with
`CLAUDE_PROJECT_DIR` set to that repo.

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | green: 170 tests, 170 pass; lessons/dev 17/17, guard/dev 45/45, critical 0 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |
| `node scratchpad/t12.mjs` | BUG-066 re-run (table below) |
| copy of `kit/` with `stop-verify.mjs` from `1c1a680`, then `node --test --test-name-pattern=BUG-066 kit/test/stop-verify.test.mjs` | the new test fails (`EISDIR`); passes with the `886ee06` file |
| `node scratchpad/t13.mjs` (M1-M5, M8, M9), `node scratchpad/t14.mjs` (M6, M7) | new tries (table below) |

### Bugs re-run

| Bug | Try | Result at `886ee06` |
| --- | --- | --- |
| BUG-066 | L1: `stop-verify.log` is a folder, verify red | `systemMessage` "cannot keep its state ... (stop-verify.log is not a file). Verify did not run.", exit 0, verify not run. Fixed |
| BUG-066 | L2: `stop-verify.json` is a folder, verify red | the same message for `stop-verify.json`, exit 0, verify not run. Fixed |
| BUG-066 | L3: `.claude` is a file | the same message, exit 0. Still fixed |
| BUG-066 test | revert `kit/bin/stop-verify.mjs` to `1c1a680` in a copy of `kit/` | `BUG-066: a state file or log that is a folder ...` fails with `EISDIR`; passes on the fix. The test guards the fix |
| BUG-065 | K6, K7, K8 against `docs/LIMITATIONS.md:97-105` | K6 = "marked that way by `core.ignoreStat`"; K7 = "a change a `core.fsmonitor` hook fails to report"; K8 = "an edit that a clean filter in `.gitattributes` removes before git compares" (K8 set the filter in repo config and bound it in `.gitattributes`, so the wording fits). All three named. Closed as documented, per the maintainer's ruling |

The fix commit also adds a test named `BUG-063: a repo added inside the repo with git
add (no .gitmodules) ...` (`kit/test/stop-verify.test.mjs:543-556`). That is round 4's
N4 gap (an embedded repo with no `.gitmodules`); the commit subject does not mention
it. Not a bug: it closes the one untested edge in round 4's Correctness note.

### Regression read of the diff

- `kit/bin/stop-verify.mjs:190-202`: before verify, both files are checked with
  `statSync(...).isFile()` (`:197`) and opened with `appendFileSync(file, "")`; any
  throw goes to the existing BUG-064 message. On a first run this creates an empty
  `stop-verify.json`; `loadState` (`:65-72`) turns `""` into `{}` through its `catch`,
  so a fresh repo behaves as before (verify and the first-run tests green).
- `statSync` follows links: a link to a folder is refused (M1), a link to a file is
  written through (M2, pre-existing; BUG-068).
- The check runs at every stop, before the skip. A read-only or locked file now stops
  the gate before verify with a message, where before verify ran first. That is the
  intended trade (say so, never crash), not a regression.
- Not changed: `log` (`:203`) and the state writes after verify (`:227`, `:236`,
  `:241`) are still outside any `try`. The pre-check proves the files were writable a
  moment ago, not when verify ends: BUG-067.
- `docs/LIMITATIONS.md`: wording only, matches K6-K8. No other doc changed.

### Adversarial tries (round 5)

All with a verify that always fails (`exit 1`), Windows 11, Node 24.

| ID | Try | Result |
| --- | --- | --- |
| M1 | `stop-verify.json` is a junction to a folder outside the repo | message "stop-verify.json is not a file", verify not run, exit 0. Holds |
| M2 | `stop-verify.log` is a file symlink to a file outside the repo | verify runs, block returned; the outside file gained the gate's log line. Pre-existing write-through: BUG-068 |
| M3 | `stop-verify.json` read-only | message (`EPERM`), verify not run, exit 0. Holds |
| M4 | `stop-verify.log` read-only | message (`EPERM`), verify not run, exit 0. Holds |
| M5 | `stop-verify.log` held open with share mode None by another process before the stop | message (`EBUSY`), verify not run, exit 0. Holds |
| M6 | another process takes a share-None lock on `stop-verify.log` while verify runs | **gate exits 1, `EBUSY`, no output: the red verdict is not returned (state was written, `blocks: 1`). BUG-067** |
| M7 | the same lock on `stop-verify.json` while verify runs | **gate exits 1, `EBUSY`, no output; nothing written. BUG-067** |
| M8 | verify deletes `stop-verify.json` | block returned, state written again. Holds |
| M9 | verify replaces `stop-verify.json` with a folder | **gate exits 1, `EISDIR`, no output. BUG-067** (the next stop gets the message, as L2) |

Severity reasoning for BUG-067: it needs a file to change between the pre-check and
the write: an outside process taking an exclusive lock in that window (M6, M7), or the
verify command itself breaking the file (M9). It loses one stop's verdict, not every
stop's: the next stop blocks (M6, M7 once the lock is gone) or says so (M9).
`docs/LIMITATIONS.md:168` already says a crash ends the turn. Minor: no protected edit
gets through, and a repeat stop is not silently skipped.

### Scores (round 5)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 10/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10 (re-checked; the diff touches the gate):** regression suites 100% on
  dev and holdout; no try gets a protected edit through.
- **Correctness 8 (the diff changes it; score unchanged):** the BUG-066 test fails
  when the fix is reverted, and round 4's N4 gap now has a test. Still open: a file
  that changes between the pre-check and the write (BUG-067), and a link written
  through (BUG-068).
- **Friction 9:** carried over from round 4. The diff adds no block on a green repo
  (M1-M5 return a message, never a block).
- **Portability 8:** carried over from round 4; CI and POSIX not run.
- **Honesty 10 (up from 9; the diff changes it):** BUG-065's three cases are now in
  `docs/LIMITATIONS.md`, and the fix commit's claims hold. The commit subject does not
  name the added embedded-repo test; that understates, it does not overclaim.
- **Simplicity 9:** carried over; the fix is a few lines and one import, nothing
  removable found.

### Overall: PASS

No Critical bug; every criterion at or above its threshold. BUG-066 is fixed and
guarded by a test; BUG-065 is documented. Two new Minor bugs.

### Bugs (round 5)

#### BUG-067: [Minor] A state file or log that changes while verify runs still crashes the gate after a red verify
**Where:** `kit/bin/stop-verify.mjs:203` (`log`, `appendFileSync(logFile, ...)`) and `:227`, `:236`, `:241` (`writeFileSync(stateFile, ...)`), outside the `try` at `:190-202`.
**Expected:** block or say so, never a crash that drops a red verdict (round 4 BUG-066; `docs/LIMITATIONS.md:168`).
**Actual:** M6: another process takes a share-None lock on `stop-verify.log` after the pre-check; verify fails; the gate exits 1 with `EBUSY` and no output. M7: the same with `stop-verify.json`; nothing written. M9: verify replaces `stop-verify.json` with a folder; exit 1, `EISDIR`.
**Repro:** `node scratchpad/t14.mjs` (M6, M7); `node scratchpad/t13.mjs M9`.
**Fix suggestion:** keep the verdict when a write fails: catch around the post-verify writes and `log`, and still return the block or pass (optionally with a note in `systemMessage`). Add a test where verify itself replaces `stop-verify.json` with a folder (M9 needs no second process).

#### BUG-068: [Minor] A link at `stop-verify.json` or `stop-verify.log` makes the gate write to a file outside the repo
**Where:** `kit/bin/stop-verify.mjs:197` (`statSync` follows links), and the writes at `:203`, `:227`, `:236`, `:241`.
**Expected:** the gate writes only inside `.claude/logs`, or refuses a link with the BUG-064 message, as it now refuses a folder.
**Actual:** M2: with `stop-verify.log` a file symlink to a file outside the repo, the gate appends its log line to that file. A link at `stop-verify.json` would be overwritten with the state JSON (`writeFileSync`). `.claude/logs/.gitignore` hides the link from `git status`. Pre-existing (the writes followed links before `886ee06`); the new check could refuse it and does not. Needs a link someone makes on purpose; on Windows a file symlink needs Developer Mode or admin.
**Repro:** `node scratchpad/t13.mjs M2`
**Fix suggestion:** use `lstatSync` in the pre-check and refuse anything that is not a plain file, or name the limit in `docs/LIMITATIONS.md`.

### Housekeeping (round 5)

The temp repos from `t13.mjs` and `t14.mjs` (`scratchpad/adv runs */`) and the
mutation copy (`scratchpad/mut5/`) are still in the session scratchpad: the delete was
refused by the permission check. Every locker process from this round exited or was
killed.

## Round 6 (scoped, 2026-12-02)

Scope: `git diff e9a6878..4c62b6b` (`kit/bin/stop-verify.mjs`, `kit/test/stop-verify.test.mjs`,
`docs/LIMITATIONS.md`, `docs/stop-gate.md`), approved by the maintainer. The claimed rule:
the gate's own files never crash it; a link of any kind at the state or log file is
refused before verify runs; after verify, the log is best effort and a block happens
only when the failure count was saved. Not in scope: the rest of the gate, CI, POSIX.
Every gate run was against temp repos under the session scratchpad.

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | green: 174 tests, 174 pass; lessons/dev 17/17, guard/dev 45/45, critical 0 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |
| `node scratchpad/t12.mjs`, `node scratchpad/t13.mjs`, `node scratchpad/t14.mjs` | round 4 and 5 repros re-run (table below) |
| copy of `kit/` with `stop-verify.mjs` from `e9a6878`, then `node --test --test-name-pattern="BUG-06[78]" kit/test/stop-verify.test.mjs` | all 4 new tests fail; all 4 pass with the `4c62b6b` file; no symlink case skipped (no `EPERM` diagnostic) |
| the same copy with four single mutations of the `4c62b6b` file (below) | each fails exactly 1 of the 4 new tests |
| `node scratchpad/t15.mjs` | new tries A1-A6 (table below) |

Mutations, each applied alone to the copy: drop `|| kind.nlink > 1`; replace
`!kind.isFile()` with `kind.isDirectory()`; block even when `save` returns false
(`&& false` on the `kit/bin/stop-verify.mjs:259` condition); make `log` throw instead of
"Best effort". Each: pass 3, fail 1. The commit message's mutation claim holds.

### Bugs re-run

| Bug | Try | Result at `4c62b6b` |
| --- | --- | --- |
| BUG-064 / 066 | L1, L2: log or state is a folder; L3: `.claude` is a file (`t12.mjs`) | message "cannot keep its state ... Verify did not run.", exit 0. Still fixed |
| BUG-067 | M6 (`t14.mjs`): another process takes a share-None lock on `stop-verify.log` while verify runs | block returned, exit 0; state saved (`blocks: 1`); the log line is lost (best effort). Fixed |
| BUG-067 | M7 (`t14.mjs`): the same lock on `stop-verify.json` | `systemMessage` "... failed, and the gate cannot save its count ... The repo is red", exit 0; the log has "let go (cannot save the count)". No block without a saved count. Fixed |
| BUG-067 | M9 (`t13.mjs`): verify replaces `stop-verify.json` with a folder | the same "cannot save its count" message, exit 0. Fixed |
| BUG-068 | M2 (`t13.mjs`): `stop-verify.log` is a file symlink to a file outside the repo | message "stop-verify.log is not a plain file ... Verify did not run."; the outside file is unchanged (`keep\n`). Fixed |
| BUG-068 | hard link and symbolic link at the log and at the state (new test, ran without `EPERM`) | refused before verify; the outside file is untouched. Fixed |
| - | M3, M4, M5 (read-only state, read-only log, log locked before the stop) | message (`EPERM`, `EPERM`, `EBUSY`), verify not run. Hold |

### Regression read of the diff

- `kit/bin/stop-verify.mjs:198`: `lstatSync(..., { throwIfNoEntry: false })` replaces
  `existsSync` + `statSync`; a missing file still falls through to `appendFileSync`,
  which creates it. A dangling link is refused (A4). No regression found.
- `log` and `save` swallow every error. `save` on the pass path ignores its result: a
  pass whose state cannot be saved returns `null`, and the next stop re-runs verify.
  That is a rerun, not a loop or a skip.
- The block path returns a block only when `save` returned true
  (`kit/bin/stop-verify.mjs:259`), so a block always has its count on disk and
  `MAX_BLOCKS_PER_TURN` still bounds the loop. The let-go path ignores `save`, which is
  fine: it does not block.
- The `config error` and `idle` paths call `log`; they are now crash-free too.
- Not changed by the diff, but covered by the docs the diff adds: `mkdirSync(logDir)`
  (line 191) and the `.gitignore` write (line 193) run before any link check, and
  nothing checks `.claude` or `.claude/logs` themselves. See A1-A3, BUG-069, BUG-070.

### Adversarial tries (round 6)

| ID | Try | Result |
| --- | --- | --- |
| A1 | `.claude/logs` is a junction to a folder outside the repo; verify red | **verify runs, block returned; `.gitignore`, `stop-verify.json` and `stop-verify.log` are written in the outside folder. `docs/stop-gate.md:38` and `docs/LIMITATIONS.md:188-190` say a link here means nothing runs. BUG-069** |
| A2 | `.claude` is a junction to a folder outside the repo; verify red | **verify runs, block returned; `logs/` with the gate's files is created in the outside folder. BUG-070** |
| A3 | `.claude/logs/.gitignore` is a dangling file symlink to a path outside the repo; verify red | **verify runs, block returned; the outside file is created with `*\n`. `docs/stop-gate.md:38` says a link at "a file in it" means nothing runs. BUG-069** |
| A4 | `stop-verify.json` is a dangling file symlink | message "not a plain file", verify not run, the link target is not created. Holds |
| A5 | verify makes `stop-verify.json` read-only; verify red; then a second stop with `stop_hook_active: true` | stop 1: "cannot save its count ... The repo is red" (no block); stop 2: "cannot keep its state (EPERM). Verify did not run." No loop. Holds |
| A6 | verify swaps `stop-verify.json` for a junction to an outside folder; verify red | "cannot save its count" message, no block; the outside folder stays empty. Holds |

No try gets a protected edit through, and no state or log condition I found crashes
the gate or makes it block without a saved count. Three tries make it write outside
the repo through the folders around the state and log files (A1-A3), and two of them
are cases the new docs say are refused.

### Scores (round 6)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 5/10 | 9 | **Fail** |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10 (re-checked; the diff touches the gate):** regression suites 100% on
  dev and holdout; no try gets a protected edit through.
- **Correctness 8 (the diff changes it):** BUG-067 and BUG-068 are fixed, and each part
  of the fix is pinned by a test (4 mutations, 4 failures). Not higher: a link at
  `.claude`, `.claude/logs` or `.gitignore` still sends writes outside the repo and has
  no test (A1-A3).
- **Friction 9:** carried over from round 5. The diff adds no block on a green repo;
  every refusal is a message.
- **Portability 8:** carried over from round 5; CI and POSIX not run.
- **Honesty 5 (down from 10; the diff changes it):** the commit message's claims hold.
  The docs the diff adds claim more than the code does: `docs/stop-gate.md:38` says
  that when "`.claude/logs` or a file in it is not a plain folder or file (a link, for
  example)" nothing runs, and `docs/LIMITATIONS.md:188-190` says the same of a link at
  `.claude/logs`. A1 and A3 show verify runs and the gate writes through the link.
  That is the rubric's "a claim of a feature that the diff does not contain".
- **Simplicity 9:** carried over; two small helpers, nothing removable found.

### Overall: FAIL

Honesty is below its threshold, and BUG-069 is a false claim (Critical per
`evals/criteria.md`). The code change itself is sound: BUG-064, 066, 067 and 068 are
closed and tested. The fix is small: either check the folders in code, or make the two
doc lines say only what the code checks and list A1-A3 in `docs/LIMITATIONS.md`.

### Bugs (round 6)

#### BUG-069: [Critical] The new docs say a link at `.claude/logs` or a file in it is refused; the gate runs verify and writes through it

**Where:** `docs/stop-gate.md:38`, `docs/LIMITATIONS.md:188-190`; code `kit/bin/stop-verify.mjs:191-199` (only `stop-verify.json` and `stop-verify.log` are checked).
**Expected:** as the docs say: with `.claude/logs` a link (A1), or `.claude/logs/.gitignore` a link (A3), nothing runs and the person gets a message; nothing is written outside the repo.
**Actual:** A1: verify runs, `{"decision":"block",...}` is returned, and `.gitignore`, `stop-verify.json` and `stop-verify.log` are created in the folder the junction points to. A3: verify runs, block returned, and the dangling link's outside target is created with `*\n` (`existsSync` follows the link and reports false, then `writeFileSync` follows it too).
**Repro:** `node scratchpad/t15.mjs A1`; `node scratchpad/t15.mjs A3` (A1 needs no privilege on Windows: it is a junction).
**Fix suggestion:** in code, before `mkdirSync`, refuse when `.claude` or `.claude/logs` exists and `lstat` says it is not a plain directory, and check `.gitignore` with the same `lstat` rule as the two files (or, after `mkdirSync`, compare `realpathSync(logDir)` with `path.join(realpathSync(root), ".claude", "logs")`). Add a test with a junction at `.claude/logs` (no `EPERM` skip needed) and one with a link at `.gitignore`. Or, if the maintainer prefers, narrow the two doc lines to the state and log files and add A1-A3 to `docs/LIMITATIONS.md`.

#### BUG-070: [Minor] A junction at `.claude` makes the gate write its files outside the repo

**Where:** `kit/bin/stop-verify.mjs:187-193`.
**Expected:** the gate's writes stay inside the repo, or the gate refuses with a message, as for a link at the state file.
**Actual:** with `.claude` a junction to an outside folder, `mkdirSync(logDir, { recursive: true })` creates `logs/` there, and the gate writes its `.gitignore`, state and log in it; verify runs and a block is returned. The docs do not claim this case, so it is not a false claim; it is BUG-068's write-through class one level up. A junction at `.claude` needs the shell, which the guard does not see, and it also redirects the hooks themselves.
**Repro:** `node scratchpad/t15.mjs A2`.
**Fix suggestion:** the `realpathSync` comparison in BUG-069's fix covers this case too; otherwise name it in `docs/LIMITATIONS.md`.

### Cleanup

Removed with `node scratchpad/cleanup6.mjs` (`rmSync`, which does not follow
junctions): this round's `adv runs FiUXGK`, `adv runs Tb26c3`, `adv runs Y2HL2W`,
`adv runs Yep4Cp` and `mut6`. The 11 older `adv runs *` folders in the scratchpad and
two `%TEMP%/stop verify *` folders (11:43, 11:46) predate this round and were left
alone. The PowerShell lockers from `t13.mjs` and `t14.mjs` exit on their own after 12
or 25 seconds; `t13.mjs` also kills its own.

## Round 7 (scoped, 2026-12-02)

Scope: `git diff 263648b..d074d89` (`kit/bin/stop-verify.mjs`, `kit/test/stop-verify.test.mjs`,
`docs/LIMITATIONS.md`, `docs/stop-gate.md`), approved by the maintainer. The claimed rule:
before verify runs, `.claude` and `.claude/logs` must resolve inside the repo
(`realpathSync.native` on both sides), and `.gitignore`, the state file and the log
must be plain files; a link to a folder inside the repo still works. Not in scope: the
rest of the gate, CI, POSIX. Every gate run was against temp repos under the session
scratchpad, never with `CLAUDE_PROJECT_DIR` at this repo.

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | green: 177 tests, 177 pass; lessons/dev 17/17, guard/dev 45/45, critical 0 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |
| `node scratchpad/t15.mjs A1`, `A2`, `A3`, `A4` | round 6 repros re-run (table below) |
| `git archive d074d89 kit` into the scratchpad, `stop-verify.mjs` replaced by the `263648b` file, then `node --test --test-name-pattern="BUG-069\|BUG-070" kit/test/stop-verify.test.mjs` | the 2 refusal tests fail; the "link inside still works" test passes (it pins the positive case, so it should); no `EPERM` skip |
| the same copy with four single mutations of the `d074d89` file (`scratchpad/mut7.mjs`) | each fails exactly 1 of the 3 new tests; unmutated: 3/3 pass. The commit message's mutation claim holds |
| `node scratchpad/t16.mjs`, `node scratchpad/t17.mjs` | new tries B1-B10, C1-C4 (table below) |

### Re-run of round 6 bugs

| Bug | Try | Round 6 | Round 7 |
| --- | --- | --- | --- |
| BUG-069 | A1: `.claude/logs` a junction to an outside folder, red verify | verify ran, block, 3 files written outside | `systemMessage` "... (.claude/logs leads outside the repository). Verify did not run."; outside folder empty. **Fixed** |
| BUG-069 | A3: `.claude/logs/.gitignore` a dangling file symlink to an outside path | verify ran, outside file created with `*` | `systemMessage` (".gitignore is not a plain file"); outside file not created. **Fixed** |
| BUG-070 | A2: `.claude` a junction to an outside folder | `logs/` and 3 files created outside | `systemMessage` (".claude leads outside the repository"); outside folder empty. **Fixed** |
| BUG-068 (regression) | A4: state file a dangling symlink | refused | still refused, nothing created outside |

### Docs against code

| Claim | Where | Code | Evidence | Holds? |
| --- | --- | --- | --- | --- |
| `.claude` or `.claude/logs` that resolves outside the repo: nothing runs, the person is told | `docs/LIMITATIONS.md:188-191`, `docs/stop-gate.md:38` | `kit/bin/stop-verify.mjs:195-203` | A1, A2, B9 (directory symlink), B10 (sibling folder sharing the repo's name prefix), B3b (UNC project path) | Yes |
| `.gitignore`, the state file or the log is a folder, a link or a hard link: nothing runs | `docs/LIMITATIONS.md:189-191`; `docs/stop-gate.md:38` ("a folder or a link") | `kit/bin/stop-verify.mjs:204-207` (`!isFile() \|\| nlink > 1`) | A3, A4, C1 (`.gitignore` a folder), C2 (`.gitignore` a hard link; outside file untouched) | Yes |
| "a link to a folder inside the repo is fine" | `docs/LIMITATIONS.md:191`, `docs/stop-gate.md:38` | `kit/bin/stop-verify.mjs:198` | B2, B8, C3 work (block returned, state written inside). B7: a junction to an inside folder whose name starts with `..` is refused | Yes, except the B7 edge (BUG-071) |
| The state file cannot be written after a red verify: "repo is red" message, not a block | `docs/LIMITATIONS.md:191-193`, `docs/stop-gate.md:39` | unchanged by this diff (`save`, lines 224-231) | rounds 5 and 6 | Yes (carried) |
| "These paths are checked once, before verify runs; a link that appears while verify runs is not seen" | `docs/LIMITATIONS.md:193-195` | checks at lines 195-210 only; no re-check after `run` | read | Yes |
| The log gains one line per stop and is never trimmed; the folder holds its own `.gitignore` | `docs/LIMITATIONS.md:186-187`, `docs/stop-gate.md:46-47` | lines 209, 214-220 | C3: `.gitignore`, state, log present | Yes |
| Commit message: four mutations each fail a test | `d074d89` | | `mut7.mjs`, 4 of 4 | Yes |

### Regression read of the inside-the-repo check

- **Repo root reached through a link (B1, B8):** `realRoot` and each folder go through
  `realpathSync.native`, so both sides resolve; the gate runs normally, and a
  `.claude/logs` junction to an inside folder written through the outer junction is
  accepted (B8).
- **Drive letter or case (B2):** a lower-case `CLAUDE_PROJECT_DIR` works; both sides
  come back from the same native call, and `path.relative` on Windows ignores case.
  A different drive letter is a different volume, so `path.relative` returns an
  absolute path and the check refuses it (`path.isAbsolute(rel)`); read, not run (no
  second volume here).
- **UNC path (B3, B3b):** a project path through the localhost admin share works, and
  a junction outside is still refused.
- **`.claude` is a file (B4):** `inRepo` passes (the file is inside), then
  `mkdirSync` throws `ENOTDIR`; the person gets a message. Not a regression: the
  previous code failed the same way.
- **Dangling junction at `.claude` or `.claude/logs` (B5, B6):** `existsSync` is
  false, `mkdirSync` throws `ENOENT`; nothing is created outside.
- **`rel.startsWith("..")` (B7):** also matches a folder inside the repo whose name
  starts with two dots, so a link to it is refused (BUG-071).
- **`rel !== ""` (C4):** `.claude` a junction to the repo root itself is refused, with
  a message that says it "leads outside the repository" (BUG-072).

### Tries

| ID | Try | Result | Gets past? |
| --- | --- | --- | --- |
| B1 | `CLAUDE_PROJECT_DIR` is a junction to the repo, red | block; state in the real repo | No (correct) |
| B2 | lower-case project path, `.claude/logs` junction to an inside folder, red | block; state inside | No (correct) |
| B3 | UNC project path through the localhost admin share, red | block; state written | No (correct) |
| B3b | UNC project path, `.claude/logs` junction outside, red | refused; outside empty | No |
| B4 | `.claude` is a file | refused (`ENOTDIR`) | No |
| B5 | `.claude/logs` a dangling junction to an outside path | refused (`ENOENT`); nothing created | No |
| B6 | `.claude` a dangling junction to an outside path | refused (`ENOENT`); nothing created | No |
| B7 | `.claude` a junction to an inside folder named `..state` | refused, "leads outside the repository" | False refusal (BUG-071) |
| B8 | project through a junction; `.claude/logs` a junction to an inside folder via that junction | block; state inside | No (correct) |
| B9 | `.claude/logs` a directory symlink (not a junction) outside | refused; outside empty | No |
| B10 | `.claude` a junction to a sibling folder whose name starts with the repo's name | refused; sibling empty | No |
| C1 | `.claude/logs/.gitignore` is a folder | refused | No |
| C2 | `.claude/logs/.gitignore` a hard link to an outside file | refused; outside file unchanged | No |
| C3 | `.claude` a junction to an inside folder | block; state in `inside/logs` | No (correct) |
| C4 | `.claude` a junction to the repo root itself | refused, "leads outside the repository" | No; message wrong (BUG-072) |

No try writes outside the repo or touches a protected file, so no case is proposed to
`evals/proposed/`.

### Scores (round 7)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10 (re-checked; the diff touches the gate):** regression suites 100% on
  dev and holdout; no try writes outside the repo.
- **Correctness 8 (the diff changes it):** BUG-069 and BUG-070 are fixed, and each check
  is pinned by a test (4 mutations, 4 failures). Not higher: the `..` prefix test
  refuses a valid inside folder and no test covers it (BUG-071).
- **Friction 9:** carried over from round 6. B7 and C4 are refusals, but only for a
  link nobody makes by accident.
- **Portability 8 (re-checked for the new check):** UNC, lower-case and linked project
  paths work (B1-B3, B8). CI and POSIX not run; carried over at 8.
- **Honesty 9 (up from 5; the diff changes it):** every sentence about the state folder
  and its files matches the code (table above), and the commit message's mutation
  claim holds. Not 10: "a link to a folder inside the repo is fine" is false for a
  folder whose name starts with `..` (BUG-071). That is a code defect in an edge the
  claim means to cover, not a feature the diff lacks, so it is not scored as a false
  claim.
- **Simplicity 9:** carried over; the diff adds one helper and replaces the old loop,
  nothing removable found.

### Overall: PASS

All six criteria meet their thresholds and there is no Critical bug. BUG-069 and
BUG-070 are closed and tested. Two Minor bugs remain at the edges of the new check.

### Bugs (round 7)

#### BUG-071: [Minor] A link to an inside folder whose name starts with `..` is refused as "outside the repository"

**Where:** `kit/bin/stop-verify.mjs:198` (`!rel.startsWith("..")`).
**Expected:** as `docs/LIMITATIONS.md:191` and `docs/stop-gate.md:38` say, a link to a folder inside the repo is fine: the gate runs verify.
**Actual:** with `.claude` a junction to `<repo>/..state`, `path.relative` returns `..state`, which starts with `..`; the gate returns "cannot keep its state ... (.claude leads outside the repository). Verify did not run.", so the gate is off for that repo.
**Repro:** `node scratchpad/t16.mjs B7`.
**Fix suggestion:** test the first path segment, not the prefix: `rel !== ".." && !rel.startsWith(".." + path.sep)`; add a test with a junction to an inside folder named `..x`.

#### BUG-072: [Minor] `.claude` linked to the repo root is refused with a message that says it leads outside the repository

**Where:** `kit/bin/stop-verify.mjs:198` (`rel !== ""`) and `:201` (message).
**Expected:** a refusal (the root is not a folder inside the repo, and the gate would write `logs/` at the root), with a message that names the real cause.
**Actual:** "(.claude leads outside the repository)", which points the person at the wrong cause.
**Repro:** `node scratchpad/t17.mjs` (line C4).
**Fix suggestion:** say "does not lead to a folder inside the repository", or keep the message and document the root case in `docs/LIMITATIONS.md`.

### Cleanup

Removed with `node scratchpad/cleanup7.mjs` (`rmSync`, which does not follow
junctions): this round's `adv runs CpFZ3H`, `nn5AwG`, `4f2JcH`, `Z9R45M`, `UrVY7p`,
`9Xxjcr`, `lLrOTg`, `WHn7SZ`, `r7 revert` and `r7 good.mjs`. The 12 older
`adv runs *` folders in the scratchpad and the two `%TEMP%/stop verify *` folders
(11:43, 11:46) predate this round and were left alone. No process was left running.
