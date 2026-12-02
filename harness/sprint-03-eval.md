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
