lessons-register, 2026-12-02, branch feature/04b-guard-paths; last commit e76ea33 (docs: hillclimb/program.md stops when dev passes every case, with no count that goes stale (maintainer approved)), plus the handoff commits
---
Goal: Get sprint 04b into main through a pull request with CI green, then start sprint 5 (spec 04, the user-level install) with a contract the maintainer approves.
Plan mode first: yes; sprint 5 starts with harness/sprint-05-contract.md, written from harness/templates/contract.md and approved before any code.
Done when:
- Pull request #5 (feature/04b-guard-paths, already pushed, CI green on both legs at dc0257e) is merged by the maintainer; check with `gh pr view 5`.
- Branch feature/05-<slug> is made from the updated main, and harness/sprint-05-contract.md is written and approved, with R4.7 edited to say the installer skips Cursor (ADR 0006), the install merging the hook only, and BUG-089 listed for docs/LIMITATIONS.md.
Don't touch: evals/**/holdout.jsonl (and do not select its lines in the editor); specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; lessons/team-lessons.md outside a lesson/* branch; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; the real home folder (spec 04 tests use --home with a temp folder); no push, pull request or merge without asking. The kit guard is live here (it now asks on .codex/, .agents/skills/, .cursor/skills/ and AGENTS.override.md), the kit Stop gate is this repo's Stop hook, and .claude/skills/propose-lesson/ must stay byte-equal to the kit template.
Read first: HANDOFF.md, harness/sprint-04b-eval.md (round 3 section), specs/04-user-install.md, docs/research/claude-code-user-install.md, harness/templates/contract.md
