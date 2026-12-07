lessons-register, 2026-12-07, branch feature/07b-going-public; last commit 016fdcd (Merge pull request #10 from ryanjmichie-git/feature/07-docs), then the handoff commit
---
Goal: Once the maintainer has merged pull request #11, cursor-agent-swarm #6 and this branch's pull request, pick the next work with the maintainer: the testing on more repositories (then the evidence wording) or spec 08.
Plan mode first: yes; whichever is picked is new work and needs a contract.
Done when:
- #11, cursor-agent-swarm #6 and this branch's pull request are merged, by the maintainer or by Claude at their request.
- The maintainer has decided whether to tick the manual-checks line in specs/success-criteria.md.
- A contract for the chosen work is approved, in harness/.
Don't touch:
- evals/**/holdout.jsonl (and do not select its lines in the editor);
- specs, evals/criteria.md, evals/gate.json and hillclimb/program.md, without approval;
- lessons/team-lessons.md, outside a lesson/* branch;
- anything under ~/.claude, ~/.cursor or ~/.grok, or in other repos;
- install-guard.mjs, except with --home and a temp folder;
- no push, pull request, merge, repo setting, visibility change or history rewrite without asking.
Commit only when npm run verify exits 0.
Read first: HANDOFF.md, README.md, docs/LIMITATIONS.md ("Not yet verified"), hillclimb/program.md ("Hill C") if spec 08 is picked
