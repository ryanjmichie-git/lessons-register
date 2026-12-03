# Handoff

Date: 2026-12-03. Sprint 06 (spec 06, GitHub enforcement) built: red-team, then
evaluator rounds 1 PASS, 2 FAIL, 3 FAIL, 4 FAIL, 5 PASS (2 to 5 scoped). Pull request
#8 merged by Claude at the maintainer's request (`a6c9a57`), CI green on all three OS
(run 47124788389; `harness/sprint-06-eval.md`, "CI evidence"). This update is on
`feature/07-docs`, made from `a6c9a57`; not pushed. Pull request #7 merged earlier
today (`10b63ab`). Claude Code 2.1.334 (`claude --version`), Windows 11, Node 24.

## Built

- `55e7385` contract (D1 to D6); `be65ad6` amended after the red-team (D1, D3 changed).
- `8af3440` research: `docs/research/cloud-agents.md`, `docs/research/github-codeowners-protection.md`.
- `ad82dd5` test, `589175d` feat: `kit/bin/check-instructions.mjs`, run in verify; raw U+FEFF in `check-lessons.mjs` and `install-guard.mjs` replaced by escapes.
- `42d6d58` test, `93183d6` feat: workflow template (3 OS, Node 24, actions v7); this repo's workflow is the template but for its `KIT:` line. `363d4cb` feat: CODEOWNERS template.
- `ebb3a9f` docs: `docs/github-setup.md`; LIMITATIONS "GitHub layer".
- `2817607` red-team (F1 to F8); `9b56568` test, `74847ca` fix: F1 (the workflow runs both kit checks itself), F2 (Unicode `Default_Ignorable_Code_Point` outside whole emoji), F4 (symlinked folders), F7 (lone CR); `c593081` docs.
- `ce6c109` round 1 PASS (BUG-104 Major, 105 to 107 Minor). `8d8603f`, `32f9515`: BUG-104, a protected file must be valid UTF-8.
- `c2ff399` round 2 FAIL (BUG-108 Critical). `135129d`, `a7c61bc`, `4a6d26f`: NUL bytes fail; control characters but tab, LF and CR fail.
- `342ec75` round 3 FAIL (BUG-109 Critical). `d6f9896`, `4eae444`: a `working-tree-encoding` attribute on a protected file fails.
- `97bd7f3` round 4 FAIL (BUG-110 Critical, 111, 112 Minor). `aaadf93`, `5f75ade`: the attribute is asked at the file's path and at its real path.
- `6dd3b5b` round 5 PASS; `9a62f32` handoff.
- `fc6e234` test: BUG-014's variant test sets `core.precomposeunicode false`; the first macOS leg (run 47123130540) failed there because git on macOS precomposed the test's decomposed path.
- On `feature/07-docs`: the CI evidence in `harness/sprint-06-eval.md`; LIMITATIONS' macOS lines say what the macOS leg now runs.

Commit messages that are wrong (history not rewritten):

- `a7c61bc` was committed with verify red (262/263: the kit import rule read `Buffer.from("# Rules")` in the new test as an import); `4a6d26f` fixed the test.
- `c2ff399` says the round 2 evaluator used "about 28k tokens"; the harness count is 39.1k.

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node kit/bin/check-instructions.mjs && node --test && node evals/run.mjs --gate

check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
check-instructions: ok (17 instruction files)
ℹ tests 267
ℹ pass 267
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

Holdout (evaluator, `--quiet`, every round): guard 17/17, lessons 7/7. Round 5
(`harness/sprint-06-eval.md`): Protection 10, Correctness 9, Friction 9, Portability 8
(CI not run), Honesty 9, Simplicity 9. Mutation checks (session scratchpad, main
session): 21 mutants, all killed; the evaluator's round 1 run left two alive (BUG-106).

Subagent tokens (harness count) against budget: docs-researcher 101.6k (80k + 20k),
red-teamer 45.5k (40k), evaluator 77.7k (60k), 39.1k (30k), 41.4k (30k), 36.7k (30k),
34.8k (25k), code-simplifier 21.0k (25k, no change). Total about 398k; every
evaluator run went over its budget.

## Decisions

- D1 changed (red-team F1, maintainer): the workflow runs `check-lessons` and `check-instructions` as its own steps, because `package.json`'s verify line is covered by no guard and no code owner.
- D3 changed (F2, maintainer): Unicode's `Default_Ignorable_Code_Point` (4,174 code points) in place of a 21-entry list, whole `RGI_Emoji` sequences exempt; the list missed 14 invisible characters.
- Control characters other than tab, LF and CR fail (maintainer): ESC codes and backspace hide text in a terminal; found by the main session, not a reviewer.
- Encoding, four bugs of one class (BUG-104, 108, 109, 110: the check read a file in other bytes than an agent might). BUG-104: the maintainer chose the fail-safe "must be valid UTF-8" over failing only the attribute. Each byte test then had a dodge; the class closed when the route that changes the bytes (a `working-tree-encoding` attribute, at the file's path and its real path) failed, and the docs claimed only "read as UTF-8".
- Fix rounds 3 and 4 went past the sprint command's limit of two, each approved by the maintainer.
- Actions at v7: checkout v7 blocks fork code only for `pull_request_target` and `workflow_run` (research note, section 9). macOS added (D2), kept only if its job is no slower than Windows.
- BUG-105, 106, 107 [Minor] deferred by the standing rule (fix behavior bugs before a first pull request, defer message and test-gap ones); BUG-112 was fixed with BUG-110.
- No CODEOWNERS file for this repo: it would name the maintainer's account in a public file.

## Artifacts

- `kit/bin/check-instructions.mjs`; `kit/test/check-instructions.test.mjs` (23 tests).
- `kit/templates/github/workflows/verify.yml`, `kit/templates/github/CODEOWNERS`; `.github/workflows/verify.yml`.
- `docs/github-setup.md`; `docs/LIMITATIONS.md` ("GitHub layer"); `docs/research/cloud-agents.md`, `docs/research/github-codeowners-protection.md`.
- `harness/sprint-06-contract.md`, `harness/sprint-06-eval.md` (rounds 1 to 5); `evals/proposed/2026-12-03-ci.md` (red-team, 10 proposed tests).

## Proposed lessons

- Commit a fix only when `npm run verify` exits 0: chain the commit to verify's exit code; a pipe to grep hides it. Source: commit `a7c61bc`, committed with 262/263.
- Build a hidden or control character from its code point (`String.fromCodePoint(0x202e)`); never type a `\u` escape in a file or command: the Write, Edit and Bash tools write the raw character. Source: `git show 589175d -- kit/bin/check-lessons.mjs` (a raw U+FEFF in a regex).
- When a check must read a file as an agent does, close the route that changes the bytes (an attribute, a link) instead of guessing the encoding harder. Source: `harness/sprint-06-eval.md`, BUG-104, 108, 109, 110.
- Carried, not yet promoted: the three in `git show 3b729ba:HANDOFF.md` and every item it carries.

## What's next

1. Done: pull request #8 merged (`a6c9a57`); CI green on all three OS at `fc6e234`; macOS (1m11s) is faster than Windows (4m18s), so it stays (D2). Its first attempt waited 15 minutes for a GitHub macOS runner and was cancelled; a re-run passed.
2. AC-06.3 done: the maintainer's hand-made register edit on `throwaway/ac-06-3`, draft pull request #9, failed `check-lessons` on all three legs (run 47136506495; `harness/sprint-06-eval.md`, "AC-06.3"). #9 closed unmerged and the branch deleted, local and remote, with the maintainer's OK.
3. D6 done: `main` requires `verify (windows-latest)` and `verify (ubuntu-latest)`; macOS runs but is not required (the maintainer's choice). It took GitHub Pro (the private repo on Free gave 403) and a doc fix: the doc's body set both `contexts` and `checks` and returned 422; it now sets `checks` only (`harness/sprint-06-eval.md`, "D6"; `docs/github-setup.md`, section 3).
4. Sprint 7 (spec 07, docs and release): README rewrite, `docs/GUARDING-INSTRUCTION-FILES.md`, LIMITATIONS in three parts, docs-reviewer PASS; ask the maintainer about R7.4 and R7.6 first.
5. The maintainer's manual checks: AC-04.3 (not run as of 2026-12-03) and AC-05.5; record dates here.
6. Carried: BUG-089 class (a device-path rule needs a spec 02 decision); the guard's symlink gap (LIMITATIONS); BUG-092, 093, 094, 101, 102, 103, 105, 106, 107; the flaky Stop gate test (`kit/test/stop-verify.test.mjs:296`); promoting proposed cases; housekeeping of temp folders.
