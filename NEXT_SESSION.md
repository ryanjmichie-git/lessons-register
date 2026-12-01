lessons-register, 2026-12-01, branch main; last commit 92dbc9d (docs: sprint 01 contract for the lesson check, approved)
---
Goal: Build sprint 1, the lesson check, from the approved contract: run /sprint 01 starting at step 2 (branch), through the evaluator, to a PASS report.
Plan mode first: no; the contract in harness/sprint-01-contract.md is already approved.
Done when:
- npm run evals -- --suite lessons prints lessons/dev: 17/17 pass | critical 0.
- harness/sprint-01-eval.md (written by the evaluator) says PASS, with holdout 7/7.
- npm run verify is green and runs the lesson check on this repo's lessons file.
- docs/decisions/0003-lesson-check-no-base.md records the fail-closed choice.
- lessons is in evals/gate.json, after the maintainer approves that edit.
- HANDOFF.md and NEXT_SESSION.md are updated with /repo-handoff.
Don't touch: evals/**/holdout.jsonl; specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no push and no pull request without asking.
Read first: harness/sprint-01-contract.md, specs/01-lesson-check.md, specs/00-product.md, evals/README.md, evals/lessons/dev.jsonl, docs/research/github-actions-refs.md, HANDOFF.md
