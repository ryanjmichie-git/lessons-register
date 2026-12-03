lessons-register, 2026-12-03, branch feature/07-docs (from main at a6c9a57, pull request #8 merged); last commit: the handoff update on this branch
---
Goal: Close sprint 6's last two items (AC-06.3, D6), then build sprint 7 (spec 07, docs and release) from a contract the maintainer approves.
Plan mode first: no for AC-06.3 and D6 (planned in harness/sprint-06-contract.md, D4 and D6); yes for sprint 7 (harness/sprint-07-contract.md from harness/templates/contract.md, approved before writing).
Done when:
- AC-06.3: done (draft pull request #9 failed check-lessons on all three OS, then closed; harness/sprint-06-eval.md, "AC-06.3").
- D6: done (main requires verify on windows and ubuntu, not macOS; the doc's body lost "contexts": [] after a 422; harness/sprint-06-eval.md, "D6").
- harness/sprint-07-contract.md is written and approved, after asking the maintainer about R7.4 (name a file-history tool?) and R7.6 (the pointer in cursor-agent-swarm).
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch (the AC-06.3 edit is the maintainer's, by hand); anything under ~/.claude, ~/.cursor, ~/.grok or in other repos (R7.6 only after asking); never run install-guard.mjs without --home and a temp folder; no push, pull request, merge, repo setting or branch deletion without asking. Never type a \u escape for a hidden character in a file or command; build it from its code point. Commit a fix only when npm run verify exits 0. The kit guard is live here with "onFailure": "block", the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-06-eval.md ("CI evidence"), docs/github-setup.md (section 3), specs/07-docs.md, specs/success-criteria.md
