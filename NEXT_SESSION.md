lessons-register, 2026-12-01, branch feature/01-lesson-check; last commit ca667bb (docs: handoff records CI green on PR #1 and LH-03 checked), plus the handoff commit
---
Goal: Once the maintainer has merged pull request #1, start sprint 02, the guard hook, with a contract the maintainer approves.
Plan mode first: yes; sprint 02 starts with harness/sprint-02-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- Pull request #1 is merged into main (CI already green on both OSes, run 46813011148).
- Branch feature/02-guard-hook is made from the updated main.
- harness/sprint-02-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no merge, and no push without asking.
Read first: HANDOFF.md, specs/00-product.md, specs/02-guard-hook.md, harness/templates/contract.md
