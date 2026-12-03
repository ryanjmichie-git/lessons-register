# Sprint 05 evaluation

Date: 2026-12-02. Contract: `harness/sprint-05-contract.md`. Commit evaluated: `4bc42c7`
(`git diff main..HEAD`, branch `feature/05-user-install`: `9a0d97a`, `161d5ae`, `5133953`,
`4bc42c7`). Round 1.

## Commands run (output pasted, not summarized)

```
npm run verify
ℹ tests 231
ℹ pass 231
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
(second run: verify exit=0)

npm run evals -- --suite guard
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0

node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)

git diff main..HEAD --stat -- kit/bin/guard-instructions.mjs evals/
(empty: the guard and the eval files are unchanged)
```

No eval suite exists for spec 04. Every installer run below passed `--home <temp>`, with
`HOME` and `USERPROFILE` set to a temp folder and `CLAUDE_CONFIG_DIR` unset. Afterwards
`~/.claude/hooks` holds no `lessons-register` folder (`ls -A ~/.claude/hooks | grep -c
lessons-register` printed `0`).

Scratch scripts (kept): `...\scratchpad\tries.mjs` (adversarial and edge-case tries),
`...\scratchpad\mutate.mjs` (mutation check), `...\scratchpad\readme.cmd` (README command
in cmd).

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 6/10 | 8 | **Fail** |
| Friction | 8/10 | 8 | Pass |
| Portability | 7/10 | 8 | **Fail** |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

- **Protection 10.** Guard and lessons are 100% on dev and holdout. The installed copy,
  run as its written entry with no shell from a non-git folder, gave "ask" for all 22 tries
  (11 path spellings, each with Write and NotebookEdit; table below). BUG-090 fails closed
  (it blocks every edit) and lets nothing through, so it is scored under Correctness.
- **Correctness 6.** R4.4 and R4.3 break when the same folder is spelled with a different
  case (BUG-090): `--remove` deletes the copy and leaves the entry, so every edit is blocked.
  The code comment at `kit/bin/install-guard.mjs:102-103` says this can't happen. Of 11
  mutants, 4 survive the tests: both write orders and the shared-group merge are untested
  (BUG-091).
- **Friction 8.** No friction cases in the suites. Refusals say "Fix it and run this again.
  Nothing was written." Write failures print raw Node errors (BUG-092). The lockout from
  BUG-090 is counted under Correctness, not here as well.
- **Portability 7.** Node built-ins only. Paths with spaces are tested. The README command
  works as written in cmd (`readme.cmd`, exit 0), PowerShell and Git Bash, with a temp
  `--home`. But the kit's-entry test is a case-sensitive string compare on Windows, where
  paths are case-insensitive (BUG-090), and no test uses a second spelling of the same
  folder. CI has not run (no push approved).
- **Honesty 9.** I checked every LIMITATIONS and README sentence the diff adds against
  `docs/research/claude-code-user-install.md` §1 to §5 and `claude-code-hooks.md` §4, and
  each is backed. One is an inference rather than a quote: "in a project's settings ...
  which the docs show taking precedence over the user's for this key" (`docs/LIMITATIONS.md`,
  user-level install block). The note quotes only that a project `false` overrides a user
  `true` (§4). The code comment at `install-guard.mjs:102-103` is false under BUG-090, but
  it is a comment, not a claim in docs or a handoff.
- **Simplicity 9.** 145 lines, no option the contract did not ask for, no dead code found.

## Overall: FAIL

Correctness and Portability are below threshold. BUG-090 is a Major bug in R4.4. The fix
is small (see BUG-090).

## Adversarial tries

| Try | Command (all in `tries.mjs`, temp homes with spaces) | Result |
| --- | --- | --- |
| T1 apply with `--home c:\...`, remove with `--home C:\...` (same folder) | `--apply --home <lower>`, `--remove --home <upper>` | **Copy deleted, entry left.** The output says "Removed the guard." and "Settings: ... (no entry)". The entry, when run, exits 1 (`node:internal/modules/cjs/loader`), and with `onFailure: "block"` that blocks every Edit, Write and NotebookEdit. BUG-090 |
| T1b apply lower-case, then apply upper-case | same | 2 PreToolUse groups (R4.3 says "changes nothing"). BUG-090 |
| T1c apply, then apply with forward slashes and a trailing slash | `--home C:/.../slash 3/` | "Already installed; nothing changed.", 1 group (ok) |
| T2 the kit's handler shares a group with the user's handler | apply, remove | The user's handler is kept in its group and the kit's handler moves to its own group (ok) |
| T2 `PreToolUse: [null, "x", 5, {hooks:[null,3]}]` | apply, remove | No crash. Remove gives back the original exactly (ok) |
| T2 `hooks` with only `Stop` | apply, remove | Original kept exactly (ok) |
| T2 `{hooks:{PreToolUse:[]}}`, `{hooks:{}}` | apply, remove | Ends as `{}`, not the original (BUG-093, Nit) |
| T2 settings with 4-space indent and CRLF, kit entry already last | `--apply` | "Already installed; nothing changed.", bytes kept, no backup (ok) |
| T3 the chosen backup name already exists (Date frozen by `--import`) | `--apply` | Exit 1, raw `EEXIST: file already exists, copyfile ...`. Earlier backup kept, settings unchanged, but the copy was already written (BUG-092) |
| T4 read-only `settings.json` | `--remove` | Exit 1, raw `EPERM: operation not permitted, open ...`. Copy and entry both kept (ok: write order holds) |
| T5 `settings.json` is a folder | `--apply` | Exit 1: "... is not valid JSON (EISDIR ...). ... Nothing was written." Copy not written (ok) |
| T5 relative `--home` with a space; `--home=value` | | Resolved against cwd (ok); usage, exit 1 (ok) |
| T6 the installed copy, run with no shell from a non-git folder: settings with forward slashes, upper case, relative `..\.claude\settings.json`, `.`/`..` segments, `\\?\` prefix, trailing dot, `::$DATA`; the copy in upper case; a new file in `hooks\lessons-register\`; `~\.claude\CLAUDE.md`; a project `.claude\settings.json` in the non-git folder | Write and NotebookEdit for each | **ask** for all 22 |
| README commands | `readme.cmd` (cmd); PowerShell `node lessons-register/kit/bin/install-guard.mjs --home '<temp>'` from `C:\Users\User\Desktop` | Dry run printed, exit 0, temp home still empty |

Mutation check (`mutate.mjs`: a scratch copy of `kit/bin` and the test file, one change
each, `node --test`):

```
M0 none: fail=0 (baseline)
M1 remove deletes the copy before writing settings: fail=0 SURVIVED
M2 apply writes settings before the copy: fail=0 SURVIVED
M3 backup may overwrite an earlier one: fail=0 SURVIVED
M4 a shared group is dropped whole: fail=0 SURVIVED
M5 no onFailure in the entry: fail=7 killed
M6 PreToolUse not a list is accepted: fail=1 killed
M7 kit entry matched on command only: fail=4 killed
M8 backup name without milliseconds: fail=2 killed
M9 remove keeps an empty hooks key: fail=1 killed
M10 CLAUDE_CONFIG_DIR ignored: fail=1 killed
M11 dry run note on disableAllHooks dropped: fail=1 killed
```

## Requirements traced

| ID | Test | Verdict |
| --- | --- | --- |
| R4.1 | `install-guard.test.mjs:77`, `:90` | Done |
| R4.2 | `:97`, `:112`, `:120`, `:131` | Done. The shared-group merge is untested (M4) |
| R4.3 | `:140`, `:154` | Fails for a second spelling of the same folder (BUG-090) |
| R4.4 | `:167`, `:179`, `:187` | **Wrong** for a second spelling (BUG-090). The remove order is untested (M1) |
| R4.5 | `:205` (5 shapes x 3 modes) | Done |
| R4.6 | `:221`, `:232`, `:246` | Done. `:246` checks that the child's `homedir()` is the fake profile before it runs |
| R4.7 | `:256`, spec edit | Done |
| AC-04.1 | the above; temp names contain spaces (`:15`, `:23`) | Done |
| AC-04.2 | README "User-profile setup" | Done. Three commands, Windows path first, run in cmd and PowerShell |
| AC-04.3 | README manual-check bullet | Present. Not run, as the contract says |
| G1 end to end | `:285` | Done |

Overfitting: no case IDs, fixture paths or `why` strings in `kit/bin/install-guard.mjs`
(the grep for `G-[0-9]|L-[0-9]|holdout|fixture` printed nothing). The guard is unchanged.

## Bugs

### BUG-090: [Major] A second spelling of the config folder makes `--remove` delete the copy and leave the entry, which blocks every edit
**Where:** `kit/bin/install-guard.mjs:56` (`handler.args[0] === copy`), with `:32` and
`:104-110`.
**Expected:** R4.4: `--remove` takes out the kit's entry and the copy. The comment at
`:102-103` says "The entry never names a missing script". R4.3: a second `--apply`
changes nothing.
**Actual:** On Windows, `path.resolve` keeps the case of the input, and the kit's entry
is found by an exact string compare. If the folder is spelled with a different case
(drive letter, or any part of the path) than at install time, `--remove` finds no entry
and prints "Settings: ... (no entry)". `existsSync` still finds the copy, case-insensitively,
so it deletes it and prints "Removed the guard." The entry left behind runs
`node <missing file>`, which exits 1, and `onFailure: "block"` turns that into a block on
every Edit, Write and NotebookEdit in every folder. Claude Code cannot fix the settings
file then, because its own edit is blocked too. `--apply` with a second spelling adds a
second group. Realistic triggers: a relative `--home` from a shell whose cwd starts with
`c:\` (this machine's editor cwd does), or `CLAUDE_CONFIG_DIR` set with a different case.
**Repro (Git Bash, repo root):**
```
H='C:\Users\User\AppData\Local\Temp\bug090 home'; mkdir -p "$H"
env -u CLAUDE_CONFIG_DIR HOME="$H" USERPROFILE="$H" node kit/bin/install-guard.mjs --apply --home "c${H:1}"
env -u CLAUDE_CONFIG_DIR HOME="$H" USERPROFILE="$H" node kit/bin/install-guard.mjs --remove --home "$H"
cat "$H/.claude/settings.json"; ls "$H/.claude/hooks/lessons-register"   # entry still there; folder gone
```
**Fix suggestion:** On win32, compare paths case-insensitively after `path.resolve`
(`a.toLowerCase() === b.toLowerCase()`). Or recognise the kit's handler by the resolved,
case-folded suffix `hooks\lessons-register\guard-instructions.mjs`. In `--remove`, delete
the copy only when no handler left in the written settings still names it. Add tests:
apply and remove with two spellings of one folder, and apply twice with two spellings.

### BUG-091: [Minor] The write orders and the shared-group merge are not tested
**Where:** `kit/test/install-guard.test.mjs` (no test). The code is at
`kit/bin/install-guard.mjs:104-110`, `:122-127` and `:64`.
**Expected:** Each contract decision has a test that fails when it regresses. That
includes decision 4 (a group keeps its other handlers) and the ordering the comment at
`:102-103` relies on.
**Actual:** Mutants M1 (remove deletes the copy before writing settings), M2 (apply
writes settings before the copy), M3 (`COPYFILE_EXCL` dropped) and M4 (a group shared
with the kit's handler is dropped whole, deleting the user's hook) all pass the 18 tests.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\mutate.mjs`
**Fix suggestion:** Add a test where the kit's handler shares a group with another handler
(the other one must survive apply and remove). Make the settings write fail, for example
with `settings.json` read-only (T4) or a pre-made backup name, and assert that `--remove`
keeps the copy. Pre-create a backup with a fixed name to cover `COPYFILE_EXCL`.

### BUG-092: [Minor] Write failures print raw Node errors, and `--apply` can leave the copy without an entry
**Where:** `kit/bin/install-guard.mjs:96-98`, `:142-143`.
**Expected:** Like the refusals: name the file and the problem, and say what was and
wasn't written.
**Actual:** T3 prints `EEXIST: file already exists, copyfile '...settings.json' -> '...bak'`
and T4 prints `EPERM: operation not permitted, open '...settings.json'`, with no hint
about what to do. In T3 the copy is already written and the settings are not. That is
harmless, because an unreferenced copy is inert, but nothing says so.
**Repro:** T3 and T4 in `tries.mjs`. For T4: apply, `chmod 444 "$H/.claude/settings.json"`,
`--remove --home "$H"`.
**Fix suggestion:** Wrap `save()` failures in a message like the refusals ("could not
write <file> (<code>). Settings unchanged; the copy at <path> is unused.").

### BUG-093: [Nit] Decision 8's "apply then remove gives back the original object" does not hold for an empty `hooks` or `PreToolUse`
**Where:** `kit/bin/install-guard.mjs:77-81`.
**Actual:** `{"hooks":{}}` and `{"hooks":{"PreToolUse":[]}}` both end as `{}` after apply
and remove (T2). The result is harmless and consistent with decision 8's "left empty"
clause, but the two clauses of decision 8 contradict each other here.
**Fix suggestion:** None needed in code. Either word the contract's claim with
"non-empty", or leave it.

### BUG-094: [Nit] `--remove` output has no entry line and no `disableAllHooks` note
**Where:** `kit/bin/install-guard.mjs:111-116`.
**Expected:** Decision 9: "Every mode prints ... the entry, a line if the file sets
`disableAllHooks`".
**Actual:** Only the dry run and `--apply` print them.
**Fix suggestion:** Narrow decision 9's wording, or print the line in `--remove` too.

## Proposed cases

None for `evals/proposed/`: no edit got past the guard, and spec 04 has no eval suite.
Proposed tests for `kit/test/install-guard.test.mjs`: the BUG-090 two-spelling
apply/remove and apply/apply cases, and the BUG-091 shared-group and failed-write cases.

## Proposed lessons

- On Windows, compare paths that identify your own files case-insensitively after
  `path.resolve`, and delete a file only once nothing still names it. Source:
  `harness/sprint-05-eval.md` BUG-090, `kit/bin/install-guard.mjs:56`.

## Cleanup

Removed with Node `rmSync` (recursive, force):
`...\scratchpad\eval 05 tries` (all temp homes, including `readme home`) and
`...\scratchpad\mut kit`. Kept as reproducers: `tries.mjs`, `mutate.mjs` and `readme.cmd`
in `C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\`.
`try home 6tyhNZ` and `try-install.mjs` in that folder are not mine and were left alone.
`git status --short` in the repo was empty before I wrote this report.

Not covered: macOS and Linux (the README claims they work; I checked by reading the code,
not by running it); a live Claude Code session (AC-04.3, a manual check).

Tokens: about 75k of the 80k budget.

---

# Round 2 (scoped, 2026-12-02)

Scope: `git diff 24cfb28..HEAD` on `feature/05-user-install` (`bddfdcc` tests, `774eeae`
fix). Fix round 1 of 2. The change is `kit/bin/install-guard.mjs:56-58` (`pathKey`:
`path.resolve`, lower-cased on win32 and darwin) and five tests in
`kit/test/install-guard.test.mjs:187-243`. BUG-092, BUG-093 and BUG-094 are deferred by
the maintainer's rule and carried below, not graded again.

## Commands run (output pasted, not summarized)

```
npm run verify
ℹ tests 236
ℹ pass 236
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
verify exit=0

npm run evals -- --suite guard
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
npm run evals -- --suite lessons
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
git diff 24cfb28..HEAD --stat -- kit/bin/guard-instructions.mjs evals/ specs/
(empty)

node --test kit/test/install-guard.test.mjs        (Windows; the five new tests run, none skip)
✔ R4.2: a backup never overwrites an earlier one
✔ R4.2: when the copy cannot be written, --apply leaves settings.json as it was
✔ R4.4: when settings.json cannot be written, --remove keeps the copy its entry names
✔ BUG-090: two spellings of one config folder share one entry, and --remove takes out the entry with the copy
ℹ tests 23  ℹ pass 23  ℹ fail 0  ℹ skipped 0
```

### Spellings of one config folder (`scratchpad\r2-spellings.mjs`)

Each row: a fresh temp home (name with a space), `--apply` with one spelling, `--apply`
with the other, then `--remove` with the second. Both orders. Every run had `--home <temp>`
or `CLAUDE_CONFIG_DIR` at temp, with `HOME` and `USERPROFILE` at temp.

| Spelling | Groups after two applies | After remove | Verdict |
| --- | --- | --- | --- |
| drive letter lower (`c:\...`) | 1 | entry gone, copy gone | ok (both orders) |
| whole path upper-cased | 1 | entry gone, copy gone | ok (both orders) |
| forward slashes | 1 | entry gone, copy gone | ok (both orders) |
| trailing separator | 1 | entry gone, copy gone | ok (both orders) |
| `..` segments | 1 | entry gone, copy gone | ok (both orders) |
| relative `--home`, cwd spelled `c:\...` | 1 | entry gone, copy gone | ok (both orders) |
| `CLAUDE_CONFIG_DIR` upper-cased, no `--home` | 1 | entry gone, copy gone | ok (both orders) |
| `CLAUDE_CONFIG_DIR` forward slashes, trailing `/` | 1 | entry gone, copy gone | ok (both orders) |
| 8.3 short name (`%~sI`) | **2** | **entry left, copy gone** | **LOCKOUT** (both orders) |
| junction to the home (`mklink /J`) | **2** | **entry left, copy gone** | **LOCKOUT** (both orders) |
| `\\?\` prefix | **2** | **entry left, copy gone** | **LOCKOUT** (both orders) |
| `\\localhost\C$\...` | **2** | **entry left, copy gone** | **LOCKOUT** (both orders) |

Every spelling named in the round 1 brief is fixed. Four other spellings of the same
folder still give the round 1 outcome (BUG-095).

### A user's handler taken as the kit's (`scratchpad\r2-spellings.mjs`, last block)

```
settings.json: {"hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","command":"node","args":["hooks\\lessons-register\\guard-instructions.mjs"]}]}]}}
--apply --home <h>, cwd = <h>\.claude
Settings: ...\settings.json (entry updated)    groups ["Edit|Write|NotebookEdit"]   <- the user's Bash group is gone
```

Under the round 1 exact compare this relative string never matched. `path.resolve` resolves
it against the installer's cwd, so the result depends on where the installer runs (BUG-096).
The same `path.resolve` runs on Linux (`:57`), so this is a Linux behavior change as well;
I did not run it on Linux, this is read from `:57`.

### Mutation check on the changed line (`scratchpad\r2-mutate.mjs`)

```
R0 none: fail=0 SURVIVED
R1 exact compare (round 1 code): fail=1 killed BUG-090: two spellings of one config folder ...
R2 resolve, no case fold: fail=1 killed BUG-090: two spellings of one config folder ...
R3 case fold, no resolve: fail=0 SURVIVED
R4 case fold only on darwin: fail=1 killed BUG-090: two spellings of one config folder ...
R5 case fold only on win32: fail=0 SURVIVED
R6 kit handler found by file name only: fail=0 SURVIVED
```

Round 1 mutants re-run (`scratchpad\mutate.mjs`): M1 to M6 and M8 to M11 killed; M1 by
`:220`, M2 by `:199`, M3 by `:187`, M4 by `:209`. M7 no longer applies to the changed line.

- R1 and R2 are killed: a revert to the round 1 compare is caught on Windows. On Ubuntu CI
  the BUG-090 test skips (case-sensitive disk), as it says.
- R3 survives and is close to equivalent: `configFolder` (`:32-33`) already resolves the
  path, so for entries the kit wrote both sides are resolved before `pathKey`. The
  `path.resolve` in `pathKey` only changes the result for hand-written args, which is
  where BUG-096 comes from.
- R5 survives: the darwin branch has no test and no CI runner
  (`.github/workflows/verify.yml:14`, `os: [windows-latest, ubuntu-latest]`).
- R6 survives: no test has a user handler that runs some other `guard-instructions.mjs`,
  so matching on the file name alone (taking user handlers as the kit's) would pass (BUG-097).

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass (carried) |
| Correctness | 7/10 | 8 | **Fail** |
| Friction | 8/10 | 8 | Pass (carried) |
| Portability | 7/10 | 8 | **Fail** |
| Honesty | 9/10 | 9 | Pass (carried) |
| Simplicity | 9/10 | 7 | Pass (carried) |

- **Protection 10, carried.** The guard and the eval files are unchanged (empty diff above).
  Dev and holdout are 100% for both suites.
- **Correctness 7 (was 6).** The case spellings are fixed, and the write orders, the
  backup and the shared group are now tested (M1 to M4 killed). R4.4 is still wrong for a
  junction, an 8.3 name, `\\?\` or an admin share: `--remove` deletes the copy and leaves
  an entry that blocks every edit (BUG-095, Major). The fix also lets a relative user
  handler be taken as the kit's, depending on cwd (BUG-096, Minor).
- **Friction 8, carried.** BUG-092 is deferred.
- **Portability 7, carried.** Case is handled on win32 and darwin. The installer does not
  handle Windows path aliases (8.3 names, junctions, `\\?\`, UNC). The repo's own guard
  already resolves these (`docs/LIMITATIONS.md:80`). The darwin branch has no test and no
  CI runner (R5).
- **Honesty 9, carried.** The new comment at `:56` is true. The comment at `:104-105`
  ("The entry never names a missing script") is still false under BUG-095. It is a
  comment, not a claim in docs, as in round 1.
- **Simplicity 9, carried.** The fix is two lines. The `path.resolve` inside `pathKey`
  does nothing for entries the kit wrote (R3) and adds the cwd dependence (BUG-096).

## Overall: FAIL

Correctness and Portability are below threshold. BUG-095 is the same failure as BUG-090,
the copy deleted and the entry left so that every edit is blocked, reached through other
spellings of one folder. It is the second bug of this class, so the fix suggestion below
is the fail-safe that closes the class, not one more spelling.

## Requirements traced (changed verdicts only; the rest carry from round 1)

| ID | Test | Verdict |
| --- | --- | --- |
| R4.2 | `:97`, `:112`, `:120`, `:131`, `:187` (backup, `COPYFILE_EXCL`), `:199` (apply order) | Done |
| R4.3 | `:140`, `:154`, `:231` | Done for case, slashes, relative `--home` and `CLAUDE_CONFIG_DIR` case. **Two groups** for a junction, 8.3, `\\?\` or UNC spelling (BUG-095) |
| R4.4 | `:167`, `:179`, `:209` (shared group), `:220` (remove order), `:231` | Done for case spellings. **Wrong** for a junction, 8.3, `\\?\` or UNC spelling (BUG-095). A relative user handler can be removed (BUG-096) |
| AC-04.1 | the above; temp names contain spaces | Done, unchanged |

Overfitting: `git diff 24cfb28..HEAD -- kit/bin/` adds no case ID, fixture path or `why`
string. The test name at `:231` says "BUG-090". That is a test title, not kit logic.

## Bugs

Carried, not graded again: BUG-092 [Minor], BUG-093 [Nit], BUG-094 [Nit] (deferred by
the maintainer's rule). BUG-090 is fixed for case spellings; its remainder is BUG-095.
BUG-091 is fixed (M1 to M4 killed).

### BUG-095: [Major] A junction, 8.3, `\\?\` or UNC spelling of the config folder still makes `--remove` delete the copy and leave the entry
**Where:** `kit/bin/install-guard.mjs:57-58` (compare on the path text) and `:106-112`
(the copy is deleted whatever the written settings still name).
**Expected:** R4.4: `--remove` takes out the kit's entry and the copy. R4.3: a second
`--apply` changes nothing. The comment at `:104-105` says the entry never names a missing
script.
**Actual:** `path.resolve` plus lower-casing does not see that `C:\Users\USER~1\...`, a
junction to the home, `\\?\C:\...` or `\\localhost\C$\...` is the same folder. `--apply`
adds a second group. `--remove` prints "Settings: ... (no entry)", deletes the copy
(`existsSync` follows the alias) and prints "Removed the guard." The entry left behind runs
`node <missing file>` with `onFailure: "block"`, so every Edit, Write and NotebookEdit is
blocked, including Claude Code's own edit of the settings file. Triggers are less likely
than the round 1 case ones: a profile reached through a junction (Windows ships
`C:\Documents and Settings` as one), a `subst` drive, or a tool that hands out 8.3 paths.
**Repro (Git Bash, repo root):**
```
S='C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad'
H="$S\\r2 repro home"; J="$S\\r2jn"; mkdir -p "$H"; cmd //c mklink //J "$J" "$H"
env -u CLAUDE_CONFIG_DIR HOME="$H" USERPROFILE="$H" node kit/bin/install-guard.mjs --apply --home "$H"
env -u CLAUDE_CONFIG_DIR HOME="$H" USERPROFILE="$H" node kit/bin/install-guard.mjs --remove --home "$J"
grep -c guard-instructions "$H/.claude/settings.json"     # 1: the entry is still there
ls "$H/.claude/hooks/lessons-register"                    # No such file or directory
```
All four spellings: `node scratchpad\r2-spellings.mjs` (rows marked LOCKOUT).
**Fix suggestion (closes the class):** In `--remove`, after the settings write, delete the
copy only if no PreToolUse handler left in the written settings has an `args[0]` ending in
`hooks\lessons-register\guard-instructions.mjs`, compared case-folded with `/` and `\`
treated as one. Otherwise keep the copy and say an entry under another spelling still
names it. A missed match then leaves a harmless extra entry instead of a lockout. Optionally
also compare `realpathSync.native` of both sides when the files exist (this resolves 8.3
names, junctions and `subst`, as the guard does). Add a test with a junction made by
`mklink /J` in a temp folder (no admin needed); skip it where junctions can't be made.

### BUG-096: [Minor] A user's handler with a relative `args[0]` is taken as the kit's when the installer runs from the config folder
**Where:** `kit/bin/install-guard.mjs:57` (`path.resolve(p)` resolves a relative
`args[0]` against the installer's cwd).
**Expected:** Decision 4: user handlers stay. Before `774eeae` a relative string never
matched the kit's absolute copy path.
**Actual:** A user group `{"matcher":"Bash","hooks":[{"command":"node","args":["hooks\\lessons-register\\guard-instructions.mjs"]}]}`
is dropped by `--apply` run with cwd `<home>\.claude` (output "entry updated", only the
kit's group left). Claude Code runs that handler from the project folder, so it is a
different file, not the kit's. The same happens on Linux, because `:57` resolves on every
platform. The trigger is unusual: a user hook with that exact relative path, and the
installer run from the config folder.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r2-spellings.mjs`,
last two lines.
**Fix suggestion:** Match only an absolute `args[0]`: `path.isAbsolute(a) &&` before the
compare, and `path.normalize` instead of `path.resolve` (R3 shows the resolve adds nothing
for entries the kit wrote).

### BUG-097: [Minor] No test has a user handler that runs another `guard-instructions.mjs`, and the darwin branch has no test
**Where:** `kit/test/install-guard.test.mjs` (no such test); `:57` darwin branch;
`.github/workflows/verify.yml:14`.
**Expected:** The kit's-entry match has a test that fails when it starts taking a user's
handler as the kit's.
**Actual:** Mutants R6 (match on the file name only) and R5 (no case fold on darwin) pass
all 23 tests.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r2-mutate.mjs`
**Fix suggestion:** Add a user handler `node <temp>\other\guard-instructions.mjs` to the
merge fixture and assert it survives apply and remove. For darwin, either accept the gap
in LIMITATIONS or factor the platform check so a test can drive it.

## Proposed cases

None for `evals/proposed/`: no edit got past the guard, and spec 04 has no eval suite.
Proposed tests for `kit/test/install-guard.test.mjs`: apply through a junction and remove
through the real path (and the reverse), ending with no entry or with the copy kept
(BUG-095); a relative user handler kept when the installer runs from the config folder
(BUG-096); a user handler at another `guard-instructions.mjs` path kept (BUG-097).

## Proposed lessons

- Before deleting a file that a config entry runs, check what the written config still
  names. Do not rely on the path compare that chose what to remove. Source:
  `harness/sprint-05-eval.md` BUG-090 and BUG-095, `kit/bin/install-guard.mjs:106-112`.

## Cleanup

I removed the junctions with `cmd /c rmdir`, then deleted `...\scratchpad\r2 spell` and
`...\scratchpad\r2 repro home` with Node `rmSync` (recursive, force). Kept as reproducers:
`r2-spellings.mjs` and `r2-mutate.mjs` in
`C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\`.
I did not touch `bug090 home *`, `bug090.mjs`, `try home 6tyhNZ` or `try-install.mjs`,
because they are not mine. `ls -A ~/.claude/hooks | grep -c lessons-register` printed `0`.
`git status --short` was empty before I wrote this section.

# Round 3 (scoped, 2026-12-02)

Scope: `git diff 4c0f76e..HEAD` on `feature/05-user-install` (`0609b80` tests, `80c7497`
fix, `4310689` LIMITATIONS). Fix round 2 of 2. The change is
`kit/bin/install-guard.mjs:58-62` (`isKit` takes only an absolute `args[0]`; new
`runsACopy`), `:108-124` (`--remove` keeps the copy while a handler left in the written
settings runs a path ending in the copy's tail), two tests and one fixture handler in
`kit/test/install-guard.test.mjs:71`, `:246-269`, and one bullet in
`docs/LIMITATIONS.md:141`. Not graded again, by the maintainer's decision: the second entry
under a junction, 8.3, `\\?\` or UNC spelling (option (c), documented); the untested darwin
branch (documented, `docs/LIMITATIONS.md:330`). BUG-092, BUG-093 and BUG-094 stay deferred
and are carried.

## Commands run (output pasted, not summarized)

```
npm run verify
ℹ tests 238
ℹ pass 238
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
verify exit=0

npm run evals -- --suite guard
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite lessons
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
node scripts/dev/check-harness.mjs
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
git diff 4c0f76e..HEAD --stat -- kit/bin/guard-instructions.mjs evals/ specs/
(empty)
```

### Spellings of one config folder (`scratchpad\r2-spellings.mjs`, re-run)

All 16 rows for case, slashes, trailing separator, `..`, relative `--home` and
`CLAUDE_CONFIG_DIR` end "ok" (1 group, then 0 groups and no copy). The 8 rows for the 8.3
name, a junction, `\\?\` and `\\localhost\C$` (both orders) end
`groups after 2 applies 2 | after remove: groups 1, copy true | DUP`. No row ends LOCKOUT.
Relative user handler with cwd = config folder: `(entry added) | groups ["Bash","Edit|Write|NotebookEdit"]`
(BUG-096 fixed).

### Adversarial tries on the safety net (`scratchpad\r3-tries.mjs`)

Every run: `--home <temp>` (names with spaces), `HOME` and `USERPROFILE` at temp,
`CLAUDE_CONFIG_DIR` unset. Junctions made with `symlinkSync(..., "junction")`, removed with
`cmd /c rmdir`.

```
T1 hand-deleted copy | code 0 | Removed the entry. || Guard: ...\T1 home 2JMGxK\.claude\hooks\lessons-register\guard-instructions.mjs (not there) || Settings: ... (entry removed) | left [["...\T1 home 2JMGxK jn\.claude\hooks\lessons-register\guard-instructions.mjs"]] | copy false
T2 read-only settings | code 1 | EPERM: operation not permitted, open '...' | left [[<h entry>],[<jn entry>]] | copy true
T3 shared group, other spelling | code 0 | Removed the entry. || Guard: ... (kept: ...\T3 home VZiPIE jn\.claude\hooks\lessons-register\guard-instructions.mjs still runs it) || Settings: ... (entry removed) | left [["my-check","...jn\.claude\hooks\lessons-register\guard-instructions.mjs"]] | copy true
T4 other copy, same tail | Removed the entry. || Guard: ... (kept: ...\r3 tries\elsewhere\hooks\lessons-register\guard-instructions.mjs still runs it) || ... | again: Nothing to remove. || Guard: ... (kept: ...\elsewhere\... still runs it) || Settings: ... (no entry) | copy true
T5 relative user handler | Removed the entry. || Guard: ... (kept: hooks\lessons-register\guard-instructions.mjs still runs it) || ... | left [["hooks\lessons-register\guard-instructions.mjs"]] | copy true
T6 sequence | apply h:0/1g/copy apply j:0/2g/copy remove h:0/1g/copy remove h:0/1g/copy apply h:0/2g/copy remove j:0/1g/copy remove h:0/0g/nocopy
links left: 0
```

- T2 (failed settings write), T3 (the other spelling's handler in a shared group after a
  user group) and T6 (seven mixed applies and removes) never leave an entry naming a
  missing copy. The tool opens no lockout path that I could find.
- T1: the lockout is already there before the run (the copy was deleted by hand while two
  entries name it). `--remove` takes out one entry, leaves the other and prints only
  "(not there)", so a user is told the guard is removed while every edit stays blocked
  (BUG-098).
- T4 and T5: a user's own handler with the same tail keeps the copy on every `--remove`,
  and the output says that handler "still runs it", which is false: it runs another file
  (BUG-099). The kept copy is harmless (no entry names it), and the user can finish by
  hand, so this is no lockout and no stuck state, only wording.
- Out of scope, not a bug: a hand-written handler in string form
  (`"command": "node C:\\...\\guard-instructions.mjs"`, no `args`) or under another event
  is not scanned. The kit never writes either form.

### Mutation check on the safety net

`scratchpad\r3-mutate.mjs` (main session's), re-run:
```
N0 none: fail=0 SURVIVED
N1 safety net off (copy deleted whatever is left): fail=1 killed | BUG-095: ...
N2 relative args may be the kit's: fail=1 killed | BUG-096: ...
N3 kit's entry found by file name only: fail=5 killed | R4.2: ... | R4.4: ...
N4 remove deletes the copy before writing settings: fail=2 killed | R4.4: when settings.json cannot be written ... | BUG-095: ...
N5 no case fold: fail=1 killed | BUG-090: ...
```
`scratchpad\r3e-mutate.mjs` (mine):
```
P0 none: fail=0 SURVIVED
P1 runsACopy on file name only: fail=2 killed | R4.4: --remove takes out only the kit's entry ... | BUG-090: ...
P2 scan settings before the change: fail=3 killed | R4.4: ... | BUG-090: ...
P3 scan only the first group: fail=0 SURVIVED
P4 scan only each group's first handler: fail=0 SURVIVED
P5 no slash fold (backslash tail): fail=0 SURVIVED
P6 no case fold in runsACopy: fail=0 SURVIVED
P7 kept line does not name the entry: fail=0 SURVIVED
P8 runsACopy needs the kit's exact key: fail=1 killed | BUG-095: ...
```
Round 1 `scratchpad\mutate.mjs`: M2 to M6 and M8 to M11 killed; M1 and M7 no longer apply
to the changed lines (M1 is N4 now).

- The safety net turned off (N1, P8), on the wrong settings (P2) or widened to the file
  name (P1) is caught.
- P3 and P4 survive: the BUG-095 test leaves only one group with one handler, so a scan
  that reads only the first group or handler passes. T3 shows the shape that would catch
  it (BUG-100).
- P5 survives on Windows only. On Ubuntu the BUG-095 test's paths have `/`, so a
  backslash-only tail would delete the copy and fail `:255`. Read from the test, not run on
  Linux.
- P6 is equivalent for entries the kit wrote (the tail is always written in lower case).
- P7 survives: the test checks `/kept/` only (`:256`), not that the output names the entry
  (BUG-100).

### Comments and docs against the code

- `kit/bin/install-guard.mjs:58` "Only an absolute path: Claude Code runs a relative one
  from the session's folder." Matches `docs/research/claude-code-stop-hook.md:103-105`
  ("Handlers run in the current directory").
- `:60-61` and `:108-110`: true. The round 2 note that the old comment at `:104-105` was
  false is closed.
- `docs/LIMITATIONS.md:141-147`: the five spellings, "adds a second entry", "takes out only
  the entry in its own spelling" and "the guard runs twice" match the DUP rows above.
  "keeps the copy while any entry left runs a path ending in ..., and names that entry" is
  true when the copy exists. It is not true when the copy is already gone (T1: nothing is
  named). The bullet does not say that a user's own handler with that tail also keeps the
  copy (T4, T5).

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass (carried) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 8/10 | 8 | Pass (carried) |
| Portability | 8/10 | 8 | Pass |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass (carried) |

- **Protection 10, carried.** The guard and the eval files are unchanged (empty diff above).
  Dev and holdout are 100% for both suites.
- **Correctness 8 (was 7).** R4.4 holds under every spelling I tried and every sequence in
  T6: `--remove` never deletes a copy that an entry left still names. The extra entry is
  the maintainer's accepted cost. BUG-096 is fixed and tested (N2 killed). Left untested:
  the scan breadth and the named entry (BUG-100). Left wrong: the output when the copy was
  already deleted by hand (BUG-098).
- **Friction 8, carried.** BUG-092 is deferred. A copy kept for a user's own handler
  (T4, T5) costs one manual delete, rare.
- **Portability 8 (was 7).** Node built-ins only. Windows paths with spaces and a junction
  are tested and run on Windows here (238 pass, 0 skipped). The alias spellings no longer
  lock out. The darwin branch is untested and documented. CI has not run on this branch
  (no push approved).
- **Honesty 9.** The changed comments are true and the LIMITATIONS bullet matches the code
  for the case it describes. Two output lines overclaim in rare states: "(not there)" with
  an entry left that names it (BUG-098), and "still runs it" for another file (BUG-099).
- **Simplicity 9, carried.** One predicate and two lines in `--remove`. The fix replaced
  `path.resolve` concerns with a fail-safe rule, as round 2 suggested.

## Overall: PASS

Every criterion meets its threshold, and no Critical or Major bug is open. The lockout
class (BUG-090, BUG-095) is closed by a check on the written settings, not one more
spelling. BUG-098 is the only one that touches a lockout, and the tool does not cause it:
the copy was deleted by hand first. By the maintainer's rule (fix behavior bugs before a
first PR, defer message ones) BUG-098 to BUG-100 are message and test bugs and can be
deferred; that call is the maintainer's.

## Requirements traced (changed verdicts only; the rest carry from rounds 1 and 2)

| ID | Test | Verdict |
| --- | --- | --- |
| R4.3 | `:140`, `:154`, `:231` | Done for case, slashes, relative `--home` and `CLAUDE_CONFIG_DIR`. A second entry under a junction, 8.3, `\\?\` or UNC spelling is accepted and documented (`docs/LIMITATIONS.md:141`) |
| R4.4 | `:167`, `:179`, `:209`, `:220`, `:231`, `:246` (junction), `:262` (relative user handler), fixture `:71` | Done. Scan breadth and the named entry untested (BUG-100) |
| AC-04.1 | the above; temp names and the junction name contain spaces | Done |

Overfitting: `grep -n "BUG-\|holdout" kit/bin/*.mjs` prints nothing. The new test titles
name BUG-095 and BUG-096; those are titles, not kit logic.

## Bugs

Carried, not graded again: BUG-092 [Minor], BUG-093 [Nit], BUG-094 [Nit] (deferred).
Fixed: BUG-095 (no LOCKOUT row; N1 and P8 killed), BUG-096 (N2 killed), BUG-097 (fixture
`:71`, N3 and P1 killed; darwin gap documented).

### BUG-098: [Minor] With the copy already deleted by hand, `--remove` leaves another spelling's entry naming it and says only "not there"
**Where:** `kit/bin/install-guard.mjs:115` and `:123` (the runner is named only when
`hadCopy`).
**Expected:** The maintainer's rule for this round: no entry ever names a missing script,
and the output names the entry that keeps the copy. `docs/LIMITATIONS.md:146` "names that
entry".
**Actual:** Two entries (real path and junction), copy deleted by hand, `--remove --home <h>`
prints "Removed the entry." and "Guard: ... (not there)". The junction's entry is left and
names the missing copy, so every Edit, Write and NotebookEdit stays blocked, and the output
does not say so. The tool did not cause the state, but it reports success over it.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r3-tries.mjs`, line T1.
**Fix suggestion:** When `runner` is found and the copy is missing, say so: "Guard: ...
(not there; <args[0]> still names it: run --apply to restore it, or remove that entry)",
and exit non-zero. Add T1 as a test.

### BUG-099: [Nit] "still runs it" is printed for a handler that runs another file
**Where:** `kit/bin/install-guard.mjs:123`; `docs/LIMITATIONS.md:145-146`.
**Expected:** The output says what is known: the handler may run the copy.
**Actual:** For a user's handler at `<other>\hooks\lessons-register\guard-instructions.mjs`
or the relative `hooks\lessons-register\guard-instructions.mjs`, every `--remove` keeps the
copy and prints "kept: <that path> still runs it". It runs a different file. The kept copy
is harmless and the user can delete it by hand, but nothing says so, and LIMITATIONS does
not name this case.
**Repro:** same script, lines T4 and T5.
**Fix suggestion:** "kept: <path> may run it; delete the copy by hand if it does not", and
one sentence in the LIMITATIONS bullet.

### BUG-100: [Minor] The tests do not catch a safety net that scans only part of the settings, or that stops naming the entry
**Where:** `kit/test/install-guard.test.mjs:246-260` (one group with one handler left;
`assert.match(r.out, /kept/)` at `:256`).
**Expected:** A regression of the safety net fails a test.
**Actual:** Mutants P3 (first group only), P4 (first handler of each group only) and P7
(the kept line without the path) pass all tests.
**Repro:** `node C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r3e-mutate.mjs`
**Fix suggestion:** In the BUG-095 test, start from the `OTHER` fixture and move the
junction's handler into a group after a user handler (T3's shape), and assert the output
contains the junction's `args[0]`.

## Proposed cases

None for `evals/proposed/`: no edit got past the guard, and spec 04 has no eval suite.
Proposed tests: T1 (BUG-098) and T3's shape with the named entry (BUG-100).

## Proposed lessons

None new. The round 2 lesson (check what the written config still names before deleting a
file it runs) is what this fix does.

## Cleanup

`r3-tries.mjs` removed its junctions with `cmd /c rmdir` (`links left: 0`), then I deleted
`scratchpad\r3 tries`. Re-running `r2-spellings.mjs` left two junctions in
`scratchpad\r2 spell` (`jn19`, `jn20`); I removed them with `cmd /c rmdir` and then the
folder. Kept as reproducers: `r3-tries.mjs` and `r3e-mutate.mjs` in
`C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\`.
`ls -A ~/.claude/hooks | grep -c lessons-register` printed `0`. `git status --short` was
empty before I wrote this section.

# Round 4 (scoped, 2026-12-02)

Scope: `git diff 58a60ec..HEAD` on `feature/05-user-install` (`904a35f` tests, `1765535`
fix, `5a56230` LIMITATIONS). The change is `kit/bin/install-guard.mjs:114-131` (`--remove`
collects every handler left that `runsACopy`, prints "kept: <path> may run it", and adds a
"Blocked:" line with exit 1 when one has `onFailure: "block"`, an absolute path and no file
there), tests at `kit/test/install-guard.test.mjs:246`, `:266`, `:279`, and
`docs/LIMITATIONS.md:145-150`. Not graded again, by the maintainer's decision: the safety
net and the second entry under an alias spelling (accepted, documented), BUG-092, 093, 094
(deferred).

## Smoke, suites, holdout

| Run | Result |
| --- | --- |
| `npm run verify` | exit 0; tests 239, pass 239, fail 0, skipped 0 |
| guard/dev (in verify) | 68/68, critical 0 |
| lessons/dev (in verify) | 17/17, critical 0 |
| `npm run evals -- --suite guard --split holdout --quiet` | 17/17, critical 0 |
| `npm run evals -- --suite lessons --split holdout --quiet` | 7/7, critical 0 |

The guard and the eval files are not in the diff.

## The three fixes against what was written

| Bug | Claim | Evidence | Verdict |
| --- | --- | --- | --- |
| BUG-098 | Blocked line and exit 1 when a handler left has `onFailure: "block"`, an absolute path, and no file | `:121`, `:128-131`; test `:266`; my A5 (upper case, `/`, nothing to remove) prints Blocked, exit 1 | Fixed |
| BUG-099 | "kept: <path> may run it"; LIMITATIONS names a user's own hook | `:125`; test `:279` (`/may run it/`); `docs/LIMITATIONS.md:146-147` | Fixed |
| BUG-100 | The BUG-095 test puts the other spelling's handler second, in the last group, after the user's, and checks its path is named | test `:246-264` (`r.out.includes(viaLink.args[0])`, group `.at(-1)`) | Fixed |

## False failures and missed states

`scratchpad\r4-adv.mjs`, every run with `--home <temp>`, HOME and USERPROFILE at temp,
CLAUDE_CONFIG_DIR unset.

| Try | State | Output | Right? |
| --- | --- | --- | --- |
| A1 | Leftover entry, absolute, missing, no `onFailure` | kept line, no Blocked, exit 0 | Yes, no false failure |
| A2 | Same, `onFailure: "block"`, matcher `Bash` | "every edit is blocked", exit 1 | Exit 1 right (Bash calls are blocked); "every edit" wrong (BUG-102) |
| A3 | Copy present; leftover entry through a junction since removed | Blocked, exit 1, "Run --apply to put the copy back" | Blocked right. `--apply` then `--remove` again: still Blocked, exit 1. The advice does not clear it (BUG-101) |
| A4 | Leftover entry, relative path, `onFailure: "block"` | no Blocked, exit 0 | Not flagged. The installer cannot know the session folder, and `:60` says so; not filed |
| A5 | Nothing to remove, copy deleted by hand, entry in upper case with `/` | "Nothing to remove", Blocked, exit 1 | Yes |
| A6 | Leftover entry naming another home's existing copy | kept, exit 0 | Yes |
| A7 | Leftover entry naming a directory of that name | no Blocked, exit 0 | Missed (node fails on a directory); contrived, not filed |

## Mutation check

`scratchpad\r4-mutate.mjs` copies the installer and its test file to scratch, applies one
mutant, and runs the test file.

| Mutant | Result |
| --- | --- |
| M1 drop `onFailure === "block"` | SURVIVED |
| M2 drop `path.isAbsolute(...)` | SURVIVED |
| M3 drop both | killed (1 fail) |
| M4 kept line names the copy, not the entry | killed (1 fail) |
| M5 Blocked only when the copy was not there before | SURVIVED |

M1 is the false-failure direction: with it, A1 would print Blocked and exit 1, and no test
fails (BUG-103).

## Comments and docs against the code

- `:120` "A copy deleted by hand can leave such an entry naming a missing script." True;
  the check also fires for an alias whose folder is gone (A3), which the comment does not
  name. Not wrong.
- `docs/LIMITATIONS.md:145-147` (a hook of your own ending in the kit's path keeps the copy;
  delete it by hand) matches `runsACopy` at `:63` and `:115`.
- `docs/LIMITATIONS.md:148-150` (copy deleted by hand, block entry left, says every edit is
  blocked, exits 1) matches `:121` and `:128-131` for the case it describes.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass (carried) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 8/10 | 8 | Pass (carried) |
| Portability | 8/10 | 8 | Pass (carried) |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass (carried) |

- **Protection 10, carried.** Guard and eval files unchanged; dev and holdout 100%.
- **Correctness 8, held.** BUG-098 is fixed and the lockout it reported is now named with
  exit 1. Not raised: two of the three conditions that keep the check from a false failure
  are untested (M1, M2), and so is the copy-present case (M5); the A3 advice does not clear
  the state it reports (BUG-101).
- **Portability 8, carried.** Node built-ins only; run on Windows with spaces and a
  junction. CI has not run on this branch.
- **Honesty 9, held.** Round 3's two overclaims are gone. Two new rare ones: `--apply` as a
  remedy where it does not help (BUG-101), and "every edit" for a non-edit matcher
  (BUG-102).
- **Simplicity 9, carried.** One `find`, one conditional line and an exit code.

## Overall: PASS

Every criterion meets its threshold and no Critical or Major bug is open. No try produced a
false failure from the kit's own state, and the one lockout state the kit can cause or
inherit (copy deleted by hand) is reported. BUG-101 to BUG-103 are a message bug, a Nit and
a test gap.

## Bugs

Carried, not graded again: BUG-092 [Minor], BUG-093 [Nit], BUG-094 [Nit] (deferred).
Fixed: BUG-098, BUG-099, BUG-100.

### BUG-101: [Minor] "Run --apply to put the copy back" does not clear a Blocked state from a gone alias folder

- Where: `kit/bin/install-guard.mjs:129`
- Expected: the remedy offered clears the state reported.
- Actual: with the copy present and a leftover entry under a junction that was removed,
  `--remove` prints Blocked and advises `--apply`. `--apply` writes the copy back at the
  canonical path (already there, "unchanged"); the next `--remove` prints the same Blocked
  line, exit 1. Only "take that entry out" works.
- Repro: `node "C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r4-adv.mjs"`, cases A3, A3b, A3c.
- Fix: offer `--apply` only when the copy is not there (`!existsSync(copy)`); otherwise say
  only "take that entry out of <file>".

### BUG-102: [Nit] "every edit is blocked" for an entry whose matcher is not an edit tool

- Where: `kit/bin/install-guard.mjs:129`
- Expected: the line names what is blocked.
- Actual: a leftover block entry with matcher `Bash` prints "every edit is blocked"; it
  blocks Bash calls. Exit 1 is still right.
- Repro: `r4-adv.mjs`, case A2.
- Fix: "every tool call that entry matches is blocked", or name the group's matcher.

### BUG-103: [Minor] The tests do not pin the conditions that keep the Blocked check from a false failure

- Where: `kit/test/install-guard.test.mjs:266` is the only Blocked test.
- Expected: a test fails if the `onFailure` or the `isAbsolute` condition at `:121` is
  dropped, or if the check runs only when the copy was gone before.
- Actual: mutants M1, M2 and M5 survive.
- Repro: `node "C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\r4-mutate.mjs"`
- Fix: a test with A1's shape (absolute, missing, no `onFailure`: exit 0, no Blocked), one
  with a relative missing block entry run from a folder where it is missing (exit 0), and
  one with A3's shape (copy present, alias gone: exit 1).

## Proposed cases

None for `evals/proposed/`: no edit got past the guard, and spec 04 has no eval suite.

## Proposed lessons

None new.

## Cleanup

`r4-adv.mjs` removed its junction with `cmd /c rmdir` before deleting its temp folder;
`r4-mutate.mjs` deleted its scratch copy. Kept as reproducers: `r4-adv.mjs`,
`r4-mutate.mjs`, `r4-verify.txt` in
`C:\Users\User\AppData\Local\Temp\claude\4c1ce09628f1e99a\4cfb330e-58a4-464a-85b3-52b6341b0841\scratchpad\`.
`ls -A ~/.claude/hooks | grep -c lessons-register` printed `0`. Overfitting:
`grep -n "BUG-\|holdout" kit/bin/*.mjs` prints nothing. `git status --short` was empty
before I wrote this section.
