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
