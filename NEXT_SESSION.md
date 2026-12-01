lessons-register, 2026-12-01, branch main; last commit: the scaffold (see git log)
---
Goal: Run /kickoff — reconcile this repo with the user-level Claude Code setup, confirm the baseline on Windows with Node 24, create the GitHub repo after asking, and get the sprint 1 contract approved.
Effort: high. Plan mode first: yes; step 0 proposes edits to .claude/ and CLAUDE.md that need approval.
Done when:
- The step 0 table is reviewed and the approved edits are committed.
- npm run verify is green on this machine; npm run evals exits 3 ("not built yet") for both suites.
- The lessons suite against cursor-agent-swarm's check reads 12/17, critical 5 (if that repo is on this machine).
- harness/sprint-01-contract.md is approved.
Don't touch: ~/.claude, ~/.cursor, ~/.grok (read only, in step 0); evals/**/holdout.jsonl; other repos.
Read first: KICKOFF.md, CLAUDE.md, specs/00-product.md, specs/01-lesson-check.md, evals/README.md
