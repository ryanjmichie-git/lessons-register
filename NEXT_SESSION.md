lessons-register, 2026-12-03, branch feature/05b-unc-git-lookup; last commit e2c4e87 (Merge pull request #6 from ryanjmichie-git/feature/05-user-install), plus the handoff commit
---
Goal: Record the maintainer's Claude Code upgrade and AC-04.3 check, fix BUG-089 on feature/05b-unc-git-lookup, then start sprint 6 (spec 06, GitHub enforcement) with a contract the maintainer approves.
Plan mode first: yes; BUG-089 touches the guard, its test and LIMITATIONS, so a short plan (test first) is approved before code; sprint 6 starts with harness/sprint-06-contract.md from harness/templates/contract.md.
Done when:
- HANDOFF.md records the Claude Code version (2.1.295 or later), the date and the result of the README's AC-04.3 check, as the maintainer reports them.
- With approval, this repo's guard entry in .claude/settings.json has "onFailure": "block".
- A CLI test sends a Write to the register through \\?\UNC\localhost\C$\... on main and gets deny; it fails before the fix; npm run verify is green; the BUG-089 bullet is gone from docs/LIMITATIONS.md; a fresh evaluator grades the fix; the pull request is open with CI green (ask before the push and the pull request).
- After that merge, branch feature/06-<slug> is made from main and harness/sprint-06-contract.md is written and approved.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos (the maintainer runs install-guard.mjs --apply on the real profile, not Claude); never run install-guard.mjs without --home and a temp folder; no push, pull request or merge without asking. The kit guard is live here (and, after the maintainer's --apply, also at user level), the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-04b-eval.md (round 3, BUG-089), kit/bin/guard-instructions.mjs (normalize() and the CLI's git and real-path lookups), specs/06-github-enforcement.md
