# Handoff

Date: 2026-12-02. Sprint 02 merged (pull request #2, `7d428b4`, CI green on both
systems). Sprint 03, the Stop gate: contract, build, seven evaluator rounds (PASS at
round 4, last scoped round 7 PASS), code-simplifier (no change), AC-03.3 dogfood.
Claude Code 2.1.292 on Windows 11, Node 24.14.1, git 2.53.0.windows.1. Branch
`feature/03-stop-gate`, 22 commits on `main` (`7d428b4`). Not pushed; no pull
request yet.

## Built

- `691e3a0` docs: contract approved (12 design decisions); `docs/research/claude-code-stop-hook.md` (docs-researcher; six facts checked word for word); spec 00 lists `verifyTimeoutSeconds` and `guardPath`.
- `5791c74` feat: R3.1, R3.2: config or `npm run verify`, block with the output tail.
- `e9c7c70` feat: R3.3: skip when unchanged; state folder that ignores itself.
- `da5d74f` feat: R3.4: 3 identical failures (digits ignored) or 8 blocks a turn end it.
- `dc02927` feat: R3.5: timeout kills the process tree.
- `cf41fcd` feat: R3.6: Stop entry in the settings template.
- `3e6d2d2` docs: `docs/stop-gate.md` (AC-03.2), LIMITATIONS.
- `529e2dc` eval round 1 FAIL (BUG-049 to 057); `c8d4531` fix round 1.
- `6592023` eval round 2 FAIL (BUG-058 to 062); `d34f97d` fix round 2.
- `4ef1939` eval round 3 FAIL (BUG-063, 064); `40f765c` fix round 3: no skip with a submodule.
- `1c1a680` eval round 4 PASS (BUG-065, 066); `886ee06` fix.
- `e9a6878` eval round 5 PASS (BUG-067, 068); `4c62b6b` fix: the gate's own files never crash it.
- `263648b` eval round 6 FAIL (BUG-069, 070: docs claimed more than the code); `d074d89` fix.
- `a4a23e1` eval round 7 PASS (BUG-071, 072); `2c59679` BUG-071 fix (not re-graded).
- `d3108f3` chore: AC-03.3, this repo runs the kit Stop gate; dev gate and `.claude/verify` removed.

Commit messages that are wrong (history not rewritten):

- `c8d4531`: says a submodule with local edits makes verify run at every stop. With `status.showUntrackedFiles=no` an untracked file in it hid (BUG-058), and with an ignore setting a commit in it hid (BUG-063). `40f765c` replaced it.
- `4c62b6b`: says it closes the class; its doc changes claimed a link at `.claude/logs` is refused, which the code did not check (BUG-069, fixed in `d074d89`).

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 176
ℹ pass 176
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45
verify exit=0

> node evals/run.mjs
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=0
```

Holdout, run by the main session with `--quiet`, at `d3108f3`:

```
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Round 7 (scoped, `harness/sprint-03-eval.md`): PASS, Protection 10, Correctness 8,
Friction 9, Portability 8 (CI not run, POSIX branch never run), Honesty 9,
Simplicity 9.

Skip path at `d3108f3`, this repo, 20 runs after one full verify (33.4 s), Windows 11:
median 143 ms, max 148 ms; node startup alone 23 ms.

Evaluator cost (subagent tokens): round 1 107k, 2 128k, 3 73k (budget 60k), 4 75k
(70k), 5 69k (40k), 6 59k (70k), 7 60k (60k); about 570k in all.

CI: not run on this branch.

## Decisions

- The contract's 12 design decisions stand (`harness/sprint-03-contract.md`), with three dated notes in it:
  - Decision 6 correction: the dev gate did catch binary edits (git diff's `index` line); `--binary` is not used.
  - Decision 4, BUG-053 (maintainer): verify starts without `NoDefaultCurrentDirectoryInExePath`, so a repo-root script runs by its bare name on Windows; the gate's own git calls keep it.
  - Decision 6, after round 3 (maintainer): a gitlink in the index means no fingerprint; verify runs at every stop. Reason: three rounds found a git setting that hid a change in a submodule (BUG-049, 058, 063).
- BUG-065 is Minor (maintainer): settings that make git miss a change (`core.ignoreStat`, clean filters, `core.fsmonitor`) are documented limits, as decision 6 builds on git's view.
- The gate's own files are one class, closed (maintainer): `.claude` and `.claude/logs` must resolve inside the repo, the three files must be plain files, writes after verify never crash it, and a block needs its count saved (BUG-064, 066 to 070).
- BUG-071 fixed without an evaluator re-check (maintainer); BUG-072 (message names the wrong cause for a `.claude` link to the repo root) is a known issue.
- Fix rounds past `/sprint`'s limit of two (rounds 3 to 7) were each approved by the maintainer; rounds 3 to 7 were scoped.
- AC-03.3 (maintainer): this repo runs `kit/bin/stop-verify.mjs` as its Stop hook with the kit defaults (`npm run verify`, 300 s); ADR 0002 amended.

## Artifacts

- `kit/bin/stop-verify.mjs` (295 lines), `kit/test/stop-verify.test.mjs` (41 tests), `kit/templates/claude/settings.json` (Stop entry).
- `docs/stop-gate.md`; `docs/LIMITATIONS.md` (Stop gate sections); `docs/research/claude-code-stop-hook.md`; `docs/research/README.md`.
- `harness/sprint-03-contract.md`; `harness/sprint-03-eval.md` (round 2, then rounds 3 to 7; round 1 at `529e2dc`).
- `evals/proposed/2026-12-02-evaluator-sprint-03.jsonl` and `.md` (P-evaluator-s03-01 to 17).
- `tests/dev-hooks.test.mjs` (AC-03.3 test); `docs/decisions/0002-dev-guards.md` (amended).

## Proposed lessons

- Write a doc sentence only for what the code checks; read each claim against the code before committing. Source: BUG-069 in `git show 263648b:harness/sprint-03-eval.md`, fixed in `d074d89`.
- After the second bug of one class, recommend the rule that closes the class over one more patch. Source: BUG-049, 058, 063; `40f765c`.
- When a fix guards one write against a bad path, guard every write to that folder in the same change. Source: BUG-066 in `git show 1c1a680:harness/sprint-03-eval.md`.
- On Windows a folder opens for appending, so an empty append does not prove a path is a file; check its type. Source: `886ee06`.
- Revert each fix once and watch its test fail before calling the test a guard; three tests here passed without their fix at first. Source: `e9c7c70`, `da5d74f`, `c8d4531` commit messages.
- Carried over, not yet promoted: never read a failed git call as "no" (BUG-044); pin git with `GIT_DIR`, not `GIT_CEILING_DIRECTORIES` (BUG-038); write scripts with a backslash to a file; set `NoDefaultCurrentDirectoryInExePath` in the process (`5ce7bc3`); check the tool version before dogfooding a field (`a14a74e`); run the old code before writing what a bug did (BUG-024); name the exact cases in a commit message (BUG-027); no `realpathSync` vs `.native` on Windows (`1fb454c`); do not select holdout lines in the editor; green suites are not proof a guard holds.

## What's next

1. Push `feature/03-stop-gate` and open its pull request (ask first). CI must pass on windows-latest and ubuntu-latest (AC-00.3); the gate's POSIX branch (`/bin/sh`, process-group kill) has never run. Known issues for the PR: BUG-072; BUG-071's fix not re-graded.
2. One-time manual checks: the gate's "repo is red" `systemMessage` shows in a real session (`docs/LIMITATIONS.md`, "Not yet verified"); the sprint 02 checks (a hook "ask" in each mode, `Edit(/**/CLAUDE.md)` on a root CLAUDE.md, the `file_path` for a `/c/...` Write).
3. Upgrade Claude Code to v2.1.295 or later, then add `"onFailure": "block"` to this repo's guard entry.
4. Promote proposed cases (sprint 02's P-sprint-02-01 to 17, P-evaluator-11 to 16; sprint 03's s03-01 to 17). Spec 00 gives the Stop gate no suite; decide whether s03 cases become one (a spec edit).
5. `docs/research/`: "when edited hooks take effect" is still planned.
6. Housekeeping: `%TEMP%\stop verify 68Rfuq` and `stop verify vqISMr` (from red test runs, not deleted); carried items (P-evaluator-10, the `%TEMP%\lessons-eval-*` leak, the first name in the first commit, `actions/checkout@v7` and `setup-node@v7` in sprint 6).
7. Sprint 04: spec 05, tool loading and the propose-lesson skill. Before its contract, decide on Cursor's docs now redirecting to Grok Build (sprint 02 contract risk 4).
