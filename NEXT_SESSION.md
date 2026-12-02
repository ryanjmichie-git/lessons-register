lessons-register, 2026-12-02, branch feature/04-tool-loading; last commit 13b3633 (refactor: drop a redundant copies check from sync's no-AGENTS.md notice; verify unchanged (210 tests, 17/17, 45/45)), plus the handoff commit
---
Goal: Get sprint 04 into main through a pull request with CI green, then start sprint 5 (spec 04, the user-level install) with a contract the maintainer approves.
Plan mode first: yes; sprint 5 starts with harness/sprint-05-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- feature/04-tool-loading is pushed and its pull request is open (after asking), with CI green on windows-latest and ubuntu-latest.
- The maintainer has merged it.
- The maintainer has decided when the guard's skill-folder gap (P-sprint-04-01 to 05, a spec 02 edit) is fixed.
- Branch feature/05-<slug> is made from the updated main, and harness/sprint-05-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; the real home folder (spec 04 tests use --home with a temp folder); no push, pull request or merge without asking. The kit guard is live here, the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-04-eval.md (round 4 section), specs/04-user-install.md, harness/templates/contract.md
