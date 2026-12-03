lessons-register, 2026-12-03, branch feature/05b-unc-git-lookup; last commit 5f29e8f (docs: sprint 05b outcome (fix reverted, BUG-089 open)), plus the handoff commit (onFailure on the guard entry, ADR 0002 amended)
---
Goal: Get pull request #7 merged, record the maintainer's AC-04.3 check, then start sprint 6 (spec 06, GitHub enforcement) with a contract the maintainer approves.
Plan mode first: yes; sprint 6 starts with harness/sprint-06-contract.md from harness/templates/contract.md, approved before code.
Done when:
- The handoff commit is pushed to pull request #7 (ask first), its description names the onFailure change, CI is green on both legs, and the maintainer has merged it.
- HANDOFF.md records the date and result of the README's AC-04.3 check, as the maintainer reports them (not run as of 2026-12-03).
- Branch feature/06-<slug> is made from the updated main, and harness/sprint-06-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos (the maintainer runs install-guard.mjs --apply on the real profile, not Claude); never run install-guard.mjs without --home and a temp folder; no push, pull request, merge or promotion of proposed cases without asking. The kit guard is live here with "onFailure": "block", the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-05b-contract.md ("Outcome"), specs/06-github-enforcement.md, harness/templates/contract.md, .github/workflows/verify.yml
