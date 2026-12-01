lessons-register, 2026-12-01, branch feature/01-lesson-check; last commit 26e96b0 (docs: spec 01 R1.3 says a line ends at LF, CR or CRLF), plus the handoff commit
---
Goal: Close the lesson check's four open Minor bugs (BUG-017 to BUG-020) on feature/01-lesson-check, get a fresh evaluator PASS, then push and open the pull request with the maintainer's yes.
Plan mode first: yes; BUG-018 to BUG-020 each need a small design choice the maintainer should see (BUG-017 is decided: the root must be the repo's top folder).
Done when:
- Each of BUG-017 to BUG-020 has a test that failed first and now passes.
- npm run verify is green, with lessons/dev 17/17 in the gate.
- A fresh evaluator writes harness/sprint-01-eval.md with PASS and holdout 7/7.
- docs/LIMITATIONS.md and docs/decisions/0003-lesson-check-no-base.md match the code.
- After the maintainer says yes: the branch is pushed, a pull request is open, CI is green on windows-latest and ubuntu-latest.
Don't touch: evals/**/holdout.jsonl; specs, evals/criteria.md, evals/gate.json and hillclimb/program.md without approval; anything under ~/.claude, ~/.cursor, ~/.grok or in other repos; no push and no pull request without asking.
Read first: HANDOFF.md, harness/sprint-01-eval.md (bugs BUG-017 to BUG-020), kit/bin/check-lessons.mjs, docs/decisions/0003-lesson-check-no-base.md, docs/LIMITATIONS.md
