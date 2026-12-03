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
