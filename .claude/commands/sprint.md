---
description: Build one spec as a sprint — contract in plan mode, build with tests, independent evaluation, fix, handoff
argument-hint: "[spec number, e.g. 01]"
disable-model-invocation: true
---

## Current state

!`git status --short --branch`
!`git log --oneline -5`

Run sprint for spec $ARGUMENTS.

1. **Contract (plan mode).** Read `specs/$ARGUMENTS-*.md`, `specs/00-product.md`,
   `specs/success-criteria.md`, `evals/README.md` and the dev cases for the spec's
   suite. If the spec needs a tool's behavior confirmed, spawn `docs-researcher` with
   the question list first and read its note. Write `harness/sprint-$ARGUMENTS-contract.md`
   from `harness/templates/contract.md`: scope, files, the requirements and AC IDs
   covered, the suite and score that must pass, what is out of scope, risks. Show it
   to me and **wait for approval**. If the spec itself looks wrong, say so now.
2. **Branch.** `git switch -c feature/$ARGUMENTS-<slug>` from `main`.
3. **Build.** Test first for each requirement (`kit/test/*.test.mjs`), then the code.
   Commit after each requirement with a conventional subject. Run the suite often:
   `npm run evals -- --suite <suite>`. Read failing cases' `why`, fix the rule, never
   the case.
4. **Verify.** `npm run verify` green, and the suite at the contract's score on dev.
5. **Evaluate.** Spawn `evaluator` with the contract path. It writes
   `harness/sprint-$ARGUMENTS-eval.md`. Do not argue with its findings in your head:
   read the repro, run it.
6. **Fix.** On FAIL, fix every Critical and Major bug, then spawn a fresh `evaluator`
   again. At most two fix rounds; after that, stop and report what is still failing.
7. **Simplify.** On PASS, spawn `code-simplifier`; confirm verify and the suite score
   are unchanged.
8. **Graduate.** If the contract says the suite graduates, propose adding it to
   `evals/gate.json` (I approve the edit).
9. **Close.** Run `/repo-handoff`. List any proposed lessons there. Commit. Ask me before
   any push or pull request.
