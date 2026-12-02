lessons-register, 2026-12-02, branch feature/03-stop-gate; last commit d3108f3 (chore: this repo runs the kit Stop gate (AC-03.3)), plus the handoff commit
---
Goal: Get sprint 03 into main through a pull request with CI green, then start sprint 04 (spec 05, tool loading and the propose-lesson skill) with a contract the maintainer approves.
Plan mode first: yes; sprint 04 starts with harness/sprint-04-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- feature/03-stop-gate is pushed and its pull request is open (after asking), with CI green on windows-latest and ubuntu-latest, the ubuntu leg including the Stop gate's timeout test.
- The maintainer has merged it.
- Branch feature/04-<slug> is made from the updated main.
- The Cursor/Grok Build docs question is decided, and harness/sprint-04-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no push, pull request or merge without asking. The kit guard is live here (CLAUDE.md, .claude/**, .git/** and kit/bin/guard-instructions.mjs ask), and the kit Stop gate is this repo's Stop hook.
Read first: HANDOFF.md, harness/sprint-03-eval.md (round 7 section), specs/05-tool-loading.md, harness/templates/contract.md
