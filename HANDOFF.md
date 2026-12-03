# Handoff

Date: 2026-12-02. Sprint 04b merged (pull request #5, `d3b9856`). Sprint 05, spec 04,
the user-level install: contract, build, four evaluator rounds (FAIL, FAIL, PASS, PASS;
rounds 2 to 4 scoped), code-simplifier (no change). Claude Code VS Code extension on
Windows 11 (version not checked), Node 24. Branch `feature/05-user-install`, 16 commits
on `main` (`d3b9856`), plus the handoff commits. Pull request #6 merged by Claude at the
maintainer's request (`e2c4e87`, 2026-12-03); CI on `main` green on both legs (run
47015085761). This handoff is committed on `feature/05b-unc-git-lookup`, made from
`e2c4e87`; not pushed.

## Built

- `9a0d97a` docs: contract approved (`harness/sprint-05-contract.md`, 9 design decisions); spec 04 R4.7 says the installer skips Cursor.
- `161d5ae` test (18 tests, all failing), `5133953` feat: `kit/bin/install-guard.mjs`, `4bc42c7` docs: README user-profile setup and AC-04.3 manual check; LIMITATIONS user install and BUG-089.
- `24cfb28` eval round 1 FAIL (BUG-090 [Major]: `c:` vs `C:` left the entry and deleted the copy, blocking every edit; BUG-091..094).
- `bddfdcc` test, `774eeae` fix: the kit's entry is matched on the resolved path, without case on win32 and darwin.
- `4c0f76e` eval round 2 FAIL (BUG-095 [Major]: junction, 8.3, `\\?\`, UNC spellings; BUG-096, 097).
- `0609b80` test, `80c7497` fix: safety net (the copy stays while any entry left may run it); only an absolute path is the kit's; `4310689` docs.
- `58a60ec` eval round 3 PASS (BUG-098, 099, 100 open).
- `904a35f` test, `1765535` fix: `--remove` names an entry left that runs a missing copy, says every edit is blocked, exits 1; `5a56230` docs.
- `a712813` eval round 4 PASS (BUG-101, 102, 103 deferred).

Commit messages that are wrong (history not rewritten):

- `774eeae`: "so no entry is left naming a missing script" held only for case spellings; round 2 found BUG-095.

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 239
ℹ pass 239
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
verify exit=0

> lessons-register@0.0.0 evals
> node evals/run.mjs
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=0
```

Holdout, run by the main session with `--quiet`, at `a712813`:

```
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Round 4 (scoped, `harness/sprint-05-eval.md`): PASS, Protection 10, Correctness 8,
Friction 8, Portability 8 (CI not run), Honesty 9, Simplicity 9.

Mutation checks (scratch scripts, session scratchpad): every mutant on the install
tests is killed except round 4's M1 (drop the `onFailure` condition of the Blocked
check), M2 (drop its `isAbsolute`), M5 (Blocked only when the copy was gone before the
run): BUG-103.

CI on pull request #6 (run 47011078300, at `5612046`): windows-latest passed. ubuntu-latest
failed once, in a Stop gate test this branch does not touch, and passed on a rerun of
that job: 239 tests, 227 pass, 0 fail, 12 skipped (eleven need Windows or a disk that
ignores case; one is this sprint's two-spellings test); guard/dev 68/68, lessons/dev 17/17.
The failure, from the first attempt's log:

```
✖ decision 8: identical failures match when long output moves the 4,000-character cut (263.128816ms)
  AssertionError [ERR_ASSERTION]: decision 10: no decision next to the message
    actual: [ 'decision', 'reason' ],
    expected: [ 'systemMessage' ],
```

Subagent tokens (harness count): evaluator round 1 78.6k (budget 80k), round 2 61.6k
(60k), round 3 68.3k (60k), round 4 47.1k (45k); code-simplifier 21.8k (30k).

## Decisions

- The installer writes `"onFailure": "block"` in the entry; the README says to install Claude Code 2.1.295+ first (maintainer). What older versions do with the field is not documented.
- Contract assumptions approved with the plan: copy at `<config>/hooks/lessons-register/`; `--remove` acts without `--apply`; `CLAUDE_CONFIG_DIR` honored when `--home` is absent; settings rewritten in 2-space JSON with a timestamped backup.
- BUG-095, the second bug of its class: the maintainer chose the safety net over a new identity rule (recommended) or a real-path compare. Cost, in LIMITATIONS: through a junction, symlink, 8.3, `\\?\` or UNC spelling, `--apply` adds a second entry and the guard runs twice until it is removed.
- After the round 3 PASS, BUG-098 to 100 fixed with a scoped re-check (maintainer). After round 4, BUG-101 [Minor, wrong advice in a message], BUG-102 [Nit], BUG-103 [Minor, test gaps] deferred by the standing rule (fix behavior bugs before a first PR, defer message and nit ones), as BUG-092 [Minor, raw Node error text], 093 and 094 [Nit, contract wording] were.
- One test commit and one feat commit for R4.1 to R4.7, not one per requirement group as the plan said: the installer is one file.
- No red-teamer: the guard did not change. code-simplifier found nothing to cut.

## Artifacts

- `kit/bin/install-guard.mjs` (160 lines); `kit/test/install-guard.test.mjs` (26 tests).
- `harness/sprint-05-contract.md`, `harness/sprint-05-eval.md` (rounds 1 to 4).
- `specs/04-user-install.md` (R4.7), `README.md` ("User-profile setup", AC-04.3 check), `docs/LIMITATIONS.md` (user install, BUG-089, not yet verified).

## Proposed lessons

- Before deleting a file that a config entry runs, check the written config for any entry that may still run it, under any spelling; never rely on the compare that chose what to remove. Source: BUG-090 and BUG-095 in `harness/sprint-05-eval.md`.
- In kit tests, pass a Node flag with its value as `--flag=value`: the kit import check reads `"--import", x` as an import. Source: `tests/kit-rules.test.mjs:29`, commit `774eeae`.
- Carried, not yet promoted: every item in the previous handoff's list (`git show d3b9856:HANDOFF.md`, "Proposed lessons").

## What's next

1. The maintainer closes this session, upgrades Claude Code to 2.1.295+, runs `node kit/bin/install-guard.mjs` (dry run) and then `--apply` on the real profile, and the README's AC-04.3 check once. Record the version, the date and the result here. Then, with approval, add `"onFailure": "block"` to this repo's guard entry in `.claude/settings.json`.
2. BUG-089 on `feature/05b-unc-git-lookup`. Still open at `e2c4e87`, re-run 2026-12-03 in a temp repo on `main`: a Write to the register through `C:\...` gets deny; through `\\?\UNC\localhost\C$\...` it gets ask, "The guard could not decide (UNKNOWN: unknown error, stat '\\localhost\HEAD')". Fix suggestion (`harness/sprint-04b-eval.md`, round 3): strip `\\?\UNC\` to `\\` before the CLI's git and real-path lookups, as `normalize()` does for `decide`; add the form to the CLI test; remove the BUG-089 bullet from `docs/LIMITATIONS.md`. Known issues of pull request #6 (BUG-092, 093, 094, 101, 102, 103) stay deferred.
3. A flaky Stop gate test, on its own branch: `kit/test/stop-verify.test.mjs:296` ("decision 8: identical failures match when long output moves the 4,000-character cut") failed once on ubuntu-latest (run 47011078300, first attempt) and passed on the rerun. It passed on ubuntu-latest in the eight earlier runs since sprint 03, and in 40 isolated runs on Windows. Ruled out: chunk boundaries (the shape rule at `kit/bin/stop-verify.mjs:141` gave the same shape for 20,000 random chunkings of the test's output). Not ruled out: the check's output cut short when `check.cjs` calls `process.exit(1)` right after 300 lines, or the gate's 1-second read after the shell exits (`PIPE_GRACE_MS`, `kit/bin/stop-verify.mjs:25`) running out on a busy runner. Needs a Linux run to reproduce (WSL here has no Node).
4. Upgrade Claude Code to 2.1.295+, then run the README's AC-04.3 check once and record the date here; add `"onFailure": "block"` to this repo's guard entry.
5. Sprint 6: spec 06, GitHub enforcement, from the updated `main`.
6. Carried: the manual checks (AC-05.5, the "repo is red" `systemMessage`, the sprint 02 checks, Cursor loading the block and `.claude/skills/`); promote the other proposed cases (`evals/proposed/2026-12-01-evaluator.*`, `2026-12-02-evaluator.*`, `-sprint-02.*`, `-evaluator-sprint-03.*`, `-evaluator-sprint-04.*`); housekeeping (`%TEMP%\stop verify 68Rfuq`, `stop verify vqISMr`, the `%TEMP%\lessons-eval-*` leak, the old scratchpad `r3n`; this session's scratchpad holds `try home *`, `bug090 home *`, `bug095 home *` and the round scripts, outside the repo).
