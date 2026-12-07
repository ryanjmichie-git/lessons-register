lessons-register, 2026-12-03, branch feature/07-docs; last commit 89e2b91 (test: evaluator PASS; BUG-113 and BUG-114 fixed), then the handoff commit
---
Goal: Ship sprint 7. With the maintainer's OK, push feature/07-docs and open its pull request. Get CI green and record the run.
Plan mode first: no; nothing new is built, and the contract (harness/sprint-07-contract.md) and HANDOFF.md cover the steps.
Done when:
- The maintainer has OK'd the push and the pull request.
- verify (windows-latest) and verify (ubuntu-latest), both required, are green, and macOS is green too. The run ID is in harness/sprint-07-eval.md.
- The pull request is merged, by the maintainer or by Claude at their request.
- HANDOFF.md records the maintainer's choices on going public: the handle in merge commits, the full name in one author field, and R7.6.
Don't touch:
- evals/**/holdout.jsonl (and do not select its lines in the editor);
- specs, evals/criteria.md, evals/gate.json and hillclimb/program.md, without approval;
- lessons/team-lessons.md, outside a lesson/* branch;
- anything under ~/.claude, ~/.cursor or ~/.grok, or in other repos (cursor-agent-swarm only for R7.6, after asking);
- install-guard.mjs, except with --home and a temp folder;
- no push, pull request, merge, repo setting, visibility change or history rewrite without asking.
Commit only when npm run verify exits 0.
Read first: HANDOFF.md, harness/sprint-07-eval.md (Evaluator, and "Evaluator bugs: what the main session did"), harness/sprint-07-contract.md, README.md
