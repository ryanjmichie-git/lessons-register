# Sprint 05b contract — BUG-089: the register through `\\?\UNC\` is denied, not asked

Date: 2026-12-03. Spec: `specs/02-guard-hook.md` (no edit). Branch: `feature/05b-unc-git-lookup`.
Status: approved by the maintainer on 2026-12-03, as written, with the six design
decisions below.

## Scope

On Windows, a Write to the register through `\\?\UNC\localhost\C$\<repo>\...` on `main`
gets the guard's fail-closed ask ("could not decide"), not the deny that `C:\<repo>\...`
and `\\localhost\C$\<repo>\...` get (BUG-089, `harness/sprint-04b-eval.md`, round 3).
The edit is still stopped; the answer is wrong. This sprint fixes it before sprint 6.

Cause, reproduced on 2026-12-03 (Node 24.14.1, Windows 11): Node's `path.win32` reads
`\\?\UNC\server\share\` as the share `UNC` on the server `?`. The CLI's walk up the
folders (`inGitDir`, `kit/bin/guard-instructions.mjs:260`) climbs past the real share
to `\\?\UNC\localhost`, and `statSync` of `HEAD` there throws `UNKNOWN`, which
`throwIfNoEntry: false` does not swallow; `hookDecision` then asks. `\\?\unc\`,
`\\.\UNC\` and `//?/UNC/` fail the same way.

## Design decisions

1. **Where.** In `hookDecision` (`:283`), each path becomes
   `path.resolve(input.cwd, fromUncDevice(fromMsys(p, process.platform)))`, so every
   lookup after it (`realPath`, `nearestFolder`, `gitStates`, `inGitDir`) sees
   `\\server\share\...`, which Node parses with the share as its root. `decide` and
   `normalize` do not change.
2. **Helper**, next to `fromMsys`: on win32 only, a leading `\\?\UNC\` or `\\.\UNC\`
   (either slash, any case) becomes `\\`. On Linux and macOS `//?/UNC/x` is an
   ordinary path. One comment line says why, as `fromMsys` has.
3. **Only the UNC form is rewritten.** The plain `\\?\` prefix stays: stripping it
   would make `\\?\Volume{GUID}\...` a path relative to cwd and lose the real-path
   catch of that form (`harness/sprint-04b-eval.md`, round 3, row 15).
4. **Before `path.resolve`, not after**, as `normalize()` does, so `..` stops at the
   share root in the CLI and in `decide` alike.
5. **No eval case.** `decide` cannot see this form (round 3, "Proposed cases"); the CLI
   test covers it.
6. **This contract** is short because the fix is one helper and one call site.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R2.1 (register denied off `lesson/*`), BUG-089 | On Windows, on `main`, a Write to the register through `\\?\UNC\`, `\\?\unc\`, `\\.\UNC\` and `//?/UNC/` with `localhost\<drive>$` is denied | `kit/test/guard-instructions.test.mjs`, "BUG-089: ..." (skips when the admin share cannot be reached) |
| R2.1 (friction) | An ordinary file through `\\?\UNC\` is allowed | same test, near miss `src\a.ts` |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-05b-contract.md` | new | this contract |
| `kit/test/guard-instructions.test.mjs` | changed | one test, written first, fails before the fix |
| `kit/bin/guard-instructions.mjs` | changed | `fromUncDevice` and its one call site |
| `docs/LIMITATIONS.md` | changed | the BUG-089 bullet goes |
| `harness/sprint-05b-eval.md` | new | evaluator report |

## Must pass at the end

- `npm run verify` green: every test (240), lessons/dev 17/17, guard/dev 68/68.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- Graduates into `evals/gate.json`: no change.
- The scratch repro (every spelling above, plus `\\?\UNC\127.0.0.1\<drive>$\...` and a
  `sub\..` form) denies.

Evaluation: `red-teamer` (budget 40k) on the CLI's handling of path prefixes, then
`evaluator` (budget 50k) on this contract and `evals/criteria.md`, with a mutation
check (the test must fail when the rewrite is removed). `code-simplifier` is skipped:
the code diff is one helper.

## Research needed first

None. The behavior is Node's `path.win32`, shown by the repro, not a tool's documented
behavior.

## Out of scope

- The Claude Code upgrade, the AC-04.3 check and `"onFailure": "block"` in this repo's
  guard entry (waiting on the maintainer).
- The flaky Stop gate test (`kit/test/stop-verify.test.mjs:296`), on its own branch.
- Known issues BUG-092, 093, 094, 101, 102, 103.
- Other device forms the red-teamer may find asking instead of denying
  (`\\?\GLOBALROOT\...`): recorded in LIMITATIONS, fixed here only if the same rule
  covers them.

## Risks and open questions

- **CI may skip the test.** If windows-latest cannot reach `\\localhost\<drive>$`, the
  test skips there; the CI log says which, and the report says so.
- **Shown path.** The deny reason shows `\\localhost\C$\...`, not the `\\?\UNC\` form
  the agent wrote, as the CLI already shows the resolved path for other forms.

## Outcome (2026-12-03): fix reverted, BUG-089 stays open

Built as planned: `fef6076` test (failed before the fix), `b898213` fix, `be2c518` docs;
`npm run verify` green (240/240, guard/dev 68/68, lessons/dev 17/17). The red-teamer
(`evals/proposed/2026-12-03-guard-cli-prefixes.md`) then found that decisions 3 and 4
were wrong: rewriting the prefix before `path.resolve` moves where `..` stops (Node's
`path` stops it at `\\?\UNC\`, Windows at `\\.\` for a `\\.\` path, the rewrite at the
share), and a doubled separator after the prefix turns into `\\\server`, which Node
reads as `C:\server`. The main session re-ran the forms (Node `writeFileSync`, temp
repo on `main`):

| Register through | Before `b898213` | After | Node writes |
| --- | --- | --- | --- |
| `\\?\UNC\localhost\C$\<repo>\...` (BUG-089) | ask | deny | register |
| `\\.\UNC\..\C:\<repo>\...` | deny | **allow** | register |
| `\\?\UNC\localhost\C$\..\C$\<repo>\...` | ask | **allow** | register |
| `\\.\UNC\localhost\C$\..\C$\<repo>\...` | ask | **allow** | register |
| `\\?\UNC\\localhost\C$\<repo>\...` | ask | **allow** | register |
| `//?/UNC//localhost/C$/<repo>/...` | ask | **allow** | register |
| `\\.\UNC\x\..\..\C:\<repo>\...` | deny | ask | register |

The third bug of one class: the guard reads a Windows device path differently from
the writer (round 3 rows 12-17, BUG-089, this). Offered "deny every device path"
(recommended), "ask on every device path" or "block the harm only", the maintainer
chose to block the harm only: `fd0b382` reverts the three commits, so `kit/` and
`docs/` match `e2c4e87` again. Against the reverted CLI, all 36 device spellings of the
register in the red-teamer's two lists ask or deny, none allows; an ordinary file
through `\\?\UNC\` still asks ("could not decide"). `docs/LIMITATIONS.md` says both,
and that some stops come from a lookup that fails, not from a rule.
