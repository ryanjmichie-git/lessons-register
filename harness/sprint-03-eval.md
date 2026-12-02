# Sprint 03 evaluation

Date: 2026-12-02. Contract: `harness/sprint-03-contract.md`. Commit evaluated: `3e6d2d2`
(branch `feature/03-stop-gate`, sprint work `main..3e6d2d2`, 7 commits).
Evaluator: the `evaluator` subagent, fresh context, Windows 11, Node 24.14.1, git
2.53.0.windows.1. WSL Ubuntu-22.04 has no Node, so the POSIX branch of the gate
(`/bin/sh`, process-group kill) was not run here. CI has not run (no push).

Out of this round by the contract's own order: AC-03.3 (a person decides after a
PASS, recorded in HANDOFF.md at close).

How scripts were run: every repro is a file run as `node <file>` (inline scripts lose
backslashes). `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/228e38aa-6cc5-4cf9-9499-fb9c50fdc308/scratchpad/`
(not in the repo). `h.mjs` there makes temp repos under `scratchpad/adv runs <random>/r N`
(a space in every path) and runs the gate as Claude Code would: `{}` on stdin,
`CLAUDE_PROJECT_DIR` set to the temp repo, never to this repo. All `adv runs *`
folders were removed after the tries (`node scratchpad/cleanup.mjs`); no process
started here is still running. Two older `%TEMP%/stop verify *` folders (11:43, 11:46,
partly deleted, one stops at `r 28`, the timeout test's repo) are not from this
round; a fresh `node --test kit/test/stop-verify.test.mjs` left none.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
...
✔ decision 9: at most 8 blocks in one chain; stop_hook_active false starts a new chain (3002.3849ms)
✔ R3.5: a timeout kills verify and everything it started, and blocks (1388.9309ms)
✔ R3.6: the template registers the gate at Stop in exec form, timeout above verify's, no matcher, no onFailure (0.2843ms)
...
ℹ tests 156
ℹ pass 156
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
```

No suite for this spec (spec 00: unit tests only). Overfitting search:
`grep -nE '\b(G|L|GH|LH|H)-[0-9]+' kit/bin/stop-verify.mjs kit/test/stop-verify.test.mjs docs/stop-gate.md`
finds nothing.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail |
| Correctness | 6/10 | 8 | Fail |
| Friction | 7/10 | 8 | Fail |
| Portability | 7/10 | 8 | Fail |
| Honesty | 8/10 | 9 | Fail |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 7:** regression suites 100% on dev and holdout, but a red repo ends its
  turn with no block and no message after a second submodule edit (BUG-049, Critical),
  and on Windows after a two-line `verify` (BUG-050).
- **Correctness 6:** every contract row has a test and verify is green, but R3.3 is
  wrong for submodules (BUG-049) and R3.1 is wrong for a BOM `package.json` (BUG-051);
  a failing `npm run verify`, detached HEAD and a CRLF config are untested (BUG-055).
- **Friction 7:** no friction in the dev suites, and the block text says what to do.
  Adversarial tries blocked three green repos (BUG-052, BUG-053, BUG-054).
- **Portability 7:** `node:` imports only (`tests/kit-rules.test.mjs`), spaces and
  backslash paths tried; CI not run, POSIX branch never run; a `verify` string acts
  differently on cmd.exe and `/bin/sh` with no warning (BUG-050), and no single
  spelling of a repo-root script works on both (BUG-053).
- **Honesty 8:** Claude Code claims cite `docs/research/claude-code-stop-hook.md`, and
  I found no claimed fix missing from the diff. But `docs/stop-gate.md:26` says the
  skip needs "same files", which is false for submodules, and `docs/stop-gate.md:14-15`
  says a timeout stops "everything it started", which `docs/LIMITATIONS.md:162`
  contradicts. Four limits found here are missing from LIMITATIONS (BUG-049, 053, 054, 056).
- **Simplicity 9:** 219 lines with no option the contract did not ask for. The two
  output buffers (`output`, `shape`) each have a test that needs them.

## Overall: FAIL

One Critical bug (BUG-049) and four criteria below threshold.

## Requirements and acceptance criteria

| ID | Test | Result |
| --- | --- | --- |
| R3.1 | `kit/test/stop-verify.test.mjs:75`, `:84`, `:92`, `:99`, `:110` | Tested; wrong for a BOM `package.json` (BUG-051). The `npm` test covers a pass only |
| R3.2 | `:126`, `:139`, `:149` | Tested and holds |
| R3.3 | `:172`, `:184`, `:210`, `:223` | Tested; wrong for submodules (BUG-049). The decision 6 correction holds: the binary-edit steps at `:195-196` pass without `--binary` |
| R3.4 | `:239`, `:252`, `:261`, `:280` | Tested and holds |
| R3.5 | `:172` (log), `:84` (npm through shell), `:309` (tree kill) | Tested; tried `npm` + `node --test` with a 60 s test under a 3 s timeout: blocked in 3.3 s, the test process gone (try B8) |
| R3.6 | `:343` | Holds |
| AC-03.1 | The six named cases, all in the file | Holds |
| AC-03.2 | `docs/stop-gate.md` "Run verify once, not twice" | Holds |
| AC-03.3 | none yet | Pending: by contract, after a PASS |
| AC-00.1, 00.2, R0.3 | `tests/kit-rules.test.mjs`; every gate test runs under `stop verify <random>/r N` | Holds |

## Adversarial tries

Scripts: `scratchpad/t1.mjs` (A*), `t2.mjs` (B*), `t3.mjs` (C*), `t4.mjs`, `repro-submodule.mjs`.

| Try | What | Result |
| --- | --- | --- |
| A1 | No config, `npm run verify` fails (cmd.exe + npm.cmd) | Blocks with npm's output. Holds |
| A1b | npm script `node ok.cjs && node check.cjs`, second exits 3 | Blocks. Holds |
| A2 | `package.json` with a UTF-8 BOM, red | "Stop gate idle" systemMessage; `npm run verify` runs and fails there (B1). **BUG-051** |
| A2b | CRLF `package.json`, red | Blocks. Holds |
| A3 | `verifyTimeoutSeconds: 3000000`, green | Blocks with "did not finish in 3000000 s" (TimeoutOverflowWarning). **BUG-052** |
| A3b | `verifyTimeoutSeconds: 1e-9`, green | Blocks with "did not finish in 1e-9 s". **BUG-052** |
| A4 | `verify: "node ok.cjs\nnode check.cjs"`, second line red | Empty output: a pass. **BUG-050** |
| A5 | `"C:\Program Files\nodejs\node.exe" "my checks/check.cjs" "a b"` | Runs, argv `["a b"]`. Holds |
| A6 | `%`, `^`, `&&` in `verify` | Arguments arrive as written. Holds |
| B2 | Green verify leaves a non-detached child holding the pipes | Passes in 189 ms (libuv kills it with its parent). Holds |
| B3 | Second submodule edit after a pass, red | Skipped, empty output, verify ran once. **BUG-049, Critical** |
| B4 | `git update-index --assume-unchanged`, file edited red after a pass | Skipped, empty output. **BUG-056** |
| B5 | Detached HEAD: pass, skip, edit, run | Runs = 2 as expected. Holds (no test) |
| B6 | `CLAUDE_PROJECT_DIR` that does not exist | Idle message, but the gate creates the folder. **BUG-057** |
| B7 | `c:\...\` path, lower-case drive, trailing backslash | Blocks. Holds |
| B8 | `npm run verify` → `node --test`, a test that sleeps 60 s, timeout 3 | Blocks in 3.3 s, the test process is gone. Holds |
| C1 | `verify: "check.cmd"` / `"gradlew check"`, file in repo root, green | Blocks: "'check.cmd' is not recognized". **BUG-053** |
| C2 | `eol=lf`, file rewritten with CRLF after a pass, verify rejects CRLF | git shows ` M`, gate blocks. Holds |
| C3 | Green verify leaves a detached child holding the pipes, timeout 3 | Blocks after 12.2 s: "did not finish in 3 s", output "all green". **BUG-054** |
| t4 | `./check.cmd`, `.\check.cmd`, `check.cmd` | Only `.\check.cmd` passes; `./` gives "'.' is not recognized" |
| Loop | Covered by the tests at `:239`, `:252`, `:261`, `:280`. Nothing found that loops past 8 | Holds |

Proposed cases: `evals/proposed/2026-12-02-evaluator-sprint-03.jsonl` and `.md`.

## Bugs

### BUG-049: [Critical] A second edit inside a submodule is skipped, so a red repo ends its turn silently
**Where:** `kit/bin/stop-verify.mjs:46-47` (the fingerprint's `git status` and `git diff HEAD`); claim at `docs/stop-gate.md:26` and `docs/LIMITATIONS.md:95`.
**Expected:** R3.3 skips only when HEAD and the working tree are unchanged. A submodule's files are in the working tree; editing one again must run verify.
**Actual:** after a pass with the submodule dirty, `git status --porcelain` prints ` M sub` and `git diff HEAD` prints `Subproject commit <sha>-dirty` both times, so the fingerprint is the same. Output of the repro:
```
stop 1 (sub edited, green): ""
git status: " M sub\n"
stop 2 (sub edited again, red): ""
verify runs: 1
log: [ 'pass in 0.0s (stop_hook_active=false)', 'skip: unchanged since the last pass (stop_hook_active=false)' ]
```
Untracked files inside a submodule behave the same way (`?` on the submodule line does not change).
**Repro:** `node scratchpad/repro-submodule.mjs`
**Fix suggestion:** read `git status --porcelain=v2 -z --untracked-files=all --ignore-submodules=none`. If any entry is a submodule with modified or untracked content (`S` with `M` or `U` in its state field), return `null`, so verify always runs. That is one line and falls back to safe. The other option is to fingerprint each submodule with `git submodule foreach --recursive`. Also add a test, and fix the doc row.

### BUG-050: [Major] On Windows a `verify` with a newline runs only its first line, and a red repo passes
**Where:** `kit/bin/stop-verify.mjs:89` (validation accepts any non-blank string), `:113` (`cmd.exe /d /s /c` stops at the newline).
**Expected:** decision 2: a config the gate cannot use runs nothing and says so. Failing that, a red command should block on both systems.
**Actual:** `{"verify": "node ok.cjs\nnode check.cjs"}`, where `check.cjs` exits 1, gives empty output (a pass) on Windows. `/bin/sh` would run both lines and block. Migrating users have a reason to write this: the dev gate's `.claude/verify` took several lines and joined them with `&&` (`scripts/dev/stop-gate.mjs:36`).
**Repro:** `node scratchpad/t1.mjs` (section A4)
**Fix suggestion:** reject `verify` strings that contain `\r` or `\n` in `readConfig` (the existing error message can name it), and add the string to the bad-config test at `kit/test/stop-verify.test.mjs:111`.

### BUG-051: [Major] A `package.json` with a UTF-8 BOM makes the gate idle, though `npm run verify` runs
**Where:** `kit/bin/stop-verify.mjs:99`. The config strips a BOM at `:81`; `package.json` does not.
**Expected:** R3.1: with no config, run `npm run verify` when `package.json` has a verify script. npm reads that file: run directly, `npm run verify` exits 1 with the script's output (try B1).
**Actual:** `{"systemMessage":"Stop gate idle: no verify command. Set \"verify\" in .lessons-register.json, or add a \"verify\" script to package.json."}`. The repo is red, nothing runs, and the message tells the person to add a script that is already there. Windows PowerShell 5 (`Set-Content -Encoding UTF8`) writes this BOM.
**Repro:** `node scratchpad/t1.mjs` (section A2)
**Fix suggestion:** apply the same `.replace(/^\uFEFF/, "")` before `JSON.parse` at `:99`, and add a BOM `package.json` to the test at `:84`.

### BUG-052: [Minor] `verifyTimeoutSeconds` above about 2,147,483 s, or a tiny fraction, passes validation and blocks a green repo at once
**Where:** `kit/bin/stop-verify.mjs:90` (any finite number above 0), `:121-124` (`setTimeout` caps at 2^31-1 ms and fires after 1 ms).
**Expected:** decision 2: a config the gate cannot use runs nothing and tells the person.
**Actual:** `3000000` → block "`node check.cjs` did not finish in 3000000 s" plus `TimeoutOverflowWarning` on stderr; `1e-9` → block "did not finish in 1e-9 s". Claude cannot fix the config, so it burns three continuations before the identical rule lets go.
**Repro:** `node scratchpad/t1.mjs` (sections A3, A3b)
**Fix suggestion:** accept only `1 <= verifyTimeoutSeconds <= 2147483` (an integer would also do), with a bad-config test. A warning when the value is at or above the hook's `timeout` would follow `docs/stop-gate.md:17`, but that is optional.

### BUG-053: [Minor] On Windows a repo-root script named without `.\` (`gradlew check`, `check.cmd`) is "not recognized", and the docs do not say so
**Where:** `kit/bin/stop-verify.mjs:207` sets `NoDefaultCurrentDirectoryInExePath=1`, and verify inherits it (`:113`). `docs/stop-gate.md` and `docs/LIMITATIONS.md` do not mention it.
**Expected:** a green repo is not blocked, or the docs give the spelling that works.
**Actual:** `verify: "check.cmd"` with a passing `check.cmd` in the root blocks with "'check.cmd' is not recognized as an internal or external command". Without the variable the same command exits 0 (try t4: `direct, var unset: 0`). Only `.\check.cmd` works; `./check.cmd` fails in cmd.exe ("'.' is not recognized"), and `.\` fails in `/bin/sh`. A config shared by Windows and Linux users therefore has no spelling that works on both. (The variable is already set in this Claude Code session's shell, so a real hook may inherit it anyway; the docs should still say it.)
**Repro:** `node scratchpad/t4.mjs`; `node scratchpad/t3.mjs` (C1, C1b)
**Fix suggestion:** this is decision 4 working as designed. Document it in `docs/stop-gate.md` and LIMITATIONS: name repo-root programs through npm scripts, or with `.\` on Windows. Or keep the variable for the gate's own `git` calls and pass verify an `env` without it. That choice is the maintainer's.

### BUG-054: [Minor] A green verify that leaves a detached child holding its output is reported as "did not finish", or hangs the gate
**Where:** `kit/bin/stop-verify.mjs:132` (resolves on `close`, which waits for every holder of the pipes); `docs/stop-gate.md:14-15` ("stops the command and everything it started").
**Expected:** verify exited 0, so the turn ends.
**Actual:** blocked after 12.2 s (when the child exited) with "`node check.cjs` did not finish in 3 s" and output "all green". `taskkill /T` at 3 s finds no tree because the shell has already exited. A child that lives past 600 s would hang the gate until Claude Code cancels the hook and drops its output. `docs/LIMITATIONS.md:162` says such a child "may survive", but not that a green run gets blocked or hung.
**Repro:** `node scratchpad/t3.mjs` (C3)
**Fix suggestion:** settle on the shell's `exit` event. Once it fires, give the pipes a short grace (about 1 s), then destroy them and use the exit code. Add the case to LIMITATIONS, and reword `docs/stop-gate.md:14-15`.

### BUG-055: [Minor] Tests miss a failing `npm run verify`, detached HEAD, and a CRLF config
**Where:** `kit/test/stop-verify.test.mjs:84` (npm pass only), no detached-HEAD or CRLF test.
**Expected:** criteria 2 names CRLF and detached HEAD. The Windows path most likely to give a false pass is the exit code through cmd.exe + `npm.cmd`.
**Actual:** all three work today (tries A1, A2b, B5), but nothing guards them.
**Repro:** `grep -n "detach\|\\\\r\\\\n\|npm" kit/test/stop-verify.test.mjs`
**Fix suggestion:** make the `:84` test fail once and assert `decision: "block"`; add a detached-HEAD skip and run; add a CRLF `.lessons-register.json`.

### BUG-056: [Minor] The skip misses edits to `assume-unchanged` and `skip-worktree` files, and LIMITATIONS does not say so
**Where:** `kit/bin/stop-verify.mjs:46-47`; `docs/LIMITATIONS.md:95` lists only ignored files.
**Expected:** every limit found is in LIMITATIONS (criterion 5).
**Actual:** after `git update-index --assume-unchanged lib.txt` and a pass, a red edit to `lib.txt` is skipped with empty output. This needs a deliberate git command, and the gate is "not a security boundary" (`docs/LIMITATIONS.md:84`), so it is a docs gap rather than a protection gap.
**Repro:** `node scratchpad/t2.mjs` (B4)
**Fix suggestion:** add these flags to the "skip ignores ignored files" bullet. Optional: return `null` when `git ls-files -v` shows any lower-case or `S` tag.

### BUG-057: [Nit] A `CLAUDE_PROJECT_DIR` that does not exist is created
**Where:** `kit/bin/stop-verify.mjs:155` (`mkdirSync(logDir, { recursive: true })`).
**Expected:** no folders made outside an existing project.
**Actual:** `scratchpad/adv runs <random>/ghost dir/.claude/logs/` is created, and the idle message is printed.
**Repro:** `node scratchpad/t2.mjs` (B6)
**Fix suggestion:** if `start` does not exist, return without writing anything.

## Proposed lessons

- Fingerprint a git working tree with submodules in mind: `status` and `diff HEAD` print the same line for every dirty state of a submodule. Source: `harness/sprint-03-eval.md` BUG-049.
