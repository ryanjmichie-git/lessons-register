lessons-register, 2026-12-02, branch feature/02-guard-hook; last commit a14a74e (chore: dogfood the kit guard; guard joins the gate (AC-02.9)), plus the handoff commit
---
Goal: Get sprint 02 into main through a pull request with CI green, then start sprint 03, the Stop gate, with a contract the maintainer approves.
Plan mode first: yes; sprint 03 starts with harness/sprint-03-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- feature/02-guard-hook is pushed and its pull request is open (after asking), with CI green on windows-latest and ubuntu-latest.
- The maintainer has merged it.
- Branch feature/03-stop-gate is made from the updated main.
- harness/sprint-03-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no push, pull request or merge without asking. The kit guard is live here: CLAUDE.md, .claude/**, .git/** and kit/bin/guard-instructions.mjs ask.
Read first: HANDOFF.md, harness/sprint-02-eval.md (round 7 section), specs/03-stop-gate.md, harness/templates/contract.md
