lessons-register, 2026-12-02, branch feature/05-user-install; last commit a712813 (docs: sprint 05 eval round 4 PASS (evaluator, scoped): BUG-098 to 100 fixed; BUG-101 [Minor], BUG-102 [Nit], BUG-103 [Minor] deferred as known issues), plus the handoff commit
---
Goal: Get sprint 05 into main through a pull request with CI green, then start sprint 6 (spec 06, GitHub enforcement) with a contract the maintainer approves.
Plan mode first: yes; sprint 6 starts with harness/sprint-06-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- feature/05-user-install is pushed and its pull request is open with CI green on windows-latest and ubuntu-latest (ask before the push and the pull request); its body lists BUG-092, 093, 094, 101, 102, 103 as known issues.
- The maintainer merges it; check with `gh pr view`.
- Branch feature/06-<slug> is made from the updated main, and harness/sprint-06-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; the real home folder (never run install-guard.mjs without --home and a temp folder); no push, pull request or merge without asking. The kit guard is live here, the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-05-eval.md (round 4 section), specs/06-*.md, harness/templates/contract.md
