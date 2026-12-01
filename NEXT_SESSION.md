lessons-register, 2026-12-01, branch feature/01-lesson-check; last commit f48ed52 (eval: sprint 01 report, round 7 (scoped): PASS), plus the handoff commit
---
Goal: Land sprint 01 (the pull request's CI green on both OSes, merged by the maintainer), then start sprint 02, the guard hook.
Plan mode first: yes; sprint 02 starts with a contract in harness/sprint-02-contract.md that the maintainer approves.
Done when:
- The sprint 01 pull request shows CI green on windows-latest and ubuntu-latest, and the maintainer has merged it.
- Any CI failure is fixed on feature/01-lesson-check with a test first, and npm run verify stays green.
- harness/sprint-02-contract.md is written from harness/templates/ and approved.
Don't touch: evals/**/holdout.jsonl; specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no merge, and no push without asking.
Read first: HANDOFF.md, harness/sprint-01-eval.md, specs/00-product.md, specs/02-guard-hook.md
