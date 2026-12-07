# Handoff

Date: 2026-12-03. Sprint 07 (spec 07, docs and release) built on `feature/07-docs`,
from `main` at `a6c9a57`: docs-reviewer round 1 FAIL, round 2 PASS (scoped), evaluator
PASS. Not pushed; no pull request. The same branch first closed sprint 6 (AC-06.3, D6).
Claude Code 2.1.334 (`claude --version`), Windows 11, Node v24.14.1.

## Built

- `81ebf16` D6: `main` requires `verify (windows-latest)` and `verify (ubuntu-latest)`. `docs/github-setup.md`'s body drops `"contexts": []` (it gave 422) and notes the 403 on a private repo under GitHub Free.
- `91069bf` the sprint 07 contract, approved.
- `5fa3528` the README rewrite (R7.1), `docs/GUARDING-INSTRUCTION-FILES.md` (R7.2), and `scripts/dev/readme.test.mjs` (AC-07.2 to 07.4).
- `e8c84b3` LIMITATIONS in three parts (R7.3).
- `f650967` docs-reviewer round 1 fixes (3 Critical, 1 Major).
- `e32d005` round 2 fixes (6 Minor, 1 Nit).
- `89e2b91` evaluator PASS; BUG-113 and BUG-114 fixed in the test.

Commit messages that are wrong (history not rewritten):

- `5fa3528` says the mutation for each copy-table row was killed. Only the hooks and settings rows were tried; the skill and import rows survived until `89e2b91` (BUG-113).
- Carried: `a7c61bc` and `c2ff399` (`git show f4da69e:HANDOFF.md`).

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node kit/bin/check-instructions.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
check-instructions: ok (17 instruction files)
ℹ tests 271
ℹ pass 271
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

Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7. Evaluator scores: Protection 10,
Correctness 8, Portability 9, Honesty 9, Simplicity 8; Friction not graded (nothing
touched it). Mutation runs on the README test: `harness/sprint-07-eval.md`. The latest
run kills all five copy rows and `"verify": "node -e 0"`. A home probe passes now and
fails against the test at `e32d005`.

Subagent tokens (harness count) against budget: docs-reviewer 74.5k (40k), 69.2k
(30k); evaluator 56.7k (40k cap, the maintainer's choice). Total 200.4k against the
contract's 180k. Every run went over its cap.

## Decisions

- **D6:** `verify (macos-latest)` runs but is not required (maintainer). A GitHub macOS outage would otherwise block every merge. The maintainer upgraded to GitHub Pro, because the private repo on Free gave 403.
- **R7.4:** no file-history tool named (maintainer).
- **R7.6:** deferred until this repo is public (maintainer). cursor-agent-swarm is public, so a link to a private repo would 404. This closes BUG-115.
- **Bake-off source:** the maintainer allowed one read-only `gh` read of the bake-off repos. The branch lists of grok-bakeoff-arena and grok-bakeoff-sweep back "each setup ran once". The wording will be revised after the maintainer's testing on more repositories.
- **D2:** repository setup is a copy table on a `lesson/setup` branch, because the register changes only on `lesson/*`. There is no repo installer: one would change spec 04.
- **D7:** README URLs carry the account handle, because R7.1 requires the demo link. The docs-reviewer found two more places, both left for the maintainer to decide before the repo goes public:
  - GitHub's merge-commit subjects carry the handle;
  - one web-merge commit's author field carries the maintainer's full name.
- **Fixed BUG-113 and BUG-114:** both are test-only, fixed under the standing rule (fix behavior gaps before a first pull request). No second evaluator round, because the sprint was over budget.
- **No code-simplifier:** `kit/` is unchanged. The suite does not graduate (spec 00).

## Artifacts

- `README.md`, `docs/GUARDING-INSTRUCTION-FILES.md` (602 words), `docs/LIMITATIONS.md`, `scripts/dev/readme.test.mjs`.
- `harness/sprint-07-contract.md`, `harness/sprint-07-eval.md` (two docs-reviewer rounds and the evaluator, verbatim, with the fix tables).
- `docs/github-setup.md` section 3 and `docs/research/github-codeowners-protection.md` section 7 (D6); `harness/sprint-06-eval.md`, "D6".

## Proposed lessons

- Claim a mutation result only for the mutants the script ran, and name them. Source: commit `5fa3528`, against `harness/sprint-07-eval.md` ("A commit message that was wrong").
- When a test runs commands from a doc, give every command a temp home, not just the installer. Source: `harness/sprint-07-eval.md`, BUG-114.
- Carried, not yet promoted: the three in `git show f4da69e:HANDOFF.md` and every item it carries.

## What's next

1. With the maintainer's OK: push `feature/07-docs` and open its pull request. `verify (windows-latest)` and `verify (ubuntu-latest)` are required; macOS runs. Record the run in `harness/sprint-07-eval.md`.
2. Before the repo goes public (the maintainer's call), decide:
   - the handle in merge-commit subjects and the full name in one author field (changing either means rewriting history);
   - then R7.6 (a pointer from cursor-agent-swarm, on a `docs/` branch there; ask first) and the manual check "The clone from GitHub".
3. The maintainer's testing on more repositories, then revise LIMITATIONS "Each setup ran once" and the README's Evidence section.
4. Manual checks: AC-04.3 and AC-05.5 (not run as of 2026-12-03) and the clone check. Record dates here.
5. Not fixed (listed in `harness/sprint-07-eval.md`, round 1):
   - long sentences in older text (LIMITATIONS, `docs/github-setup.md`, `docs/stop-gate.md`);
   - the test does not parse `~~~` fences;
   - Manual checks are matched by substring.
6. Delete the temp folders the subagents could not remove: `C:\Users\User\AppData\Local\Temp\drv07.CAuU`, `C:\Users\User\AppData\Local\Temp\drv07r2.qTSx`, and the evaluator's `/tmp/tmp.whN8XH3G8t/lr` (Git Bash path).
7. Spec 08 (optional, paid; ask first). `specs/success-criteria.md` counts (AC-00.4).
8. Carried:
   - the BUG-089 class;
   - the guard's symlink gap;
   - BUG-092, 093, 094, 101, 102, 103, 105, 106, 107;
   - the flaky Stop gate test (`kit/test/stop-verify.test.mjs:296`);
   - promoting proposed cases;
   - housekeeping of temp folders.
