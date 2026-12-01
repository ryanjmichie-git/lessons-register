---
description: Write HANDOFF.md and NEXT_SESSION.md so the next session can start cold
---

!`git status --short --branch`
!`git log --oneline -8`

Run `npm run verify` and `npm run evals` first, and keep their output for the test status.

Update `HANDOFF.md` in its existing format: a dated header, then **Built** (commit
hashes and one line each), **Decisions** (each with its reason; link ADRs),
**Artifacts** (paths), **Proposed lessons** (one line each, with a source a teammate
can open), and **What's next**. Paste real command output for test status; never
paraphrase it.

Rewrite `NEXT_SESSION.md` in this exact shape:

```
lessons-register, <date>, branch <branch>; last commit <hash> (<subject>)
---
Goal: <one sentence>
Effort: <low|medium|high>. Plan mode first: <yes|no>; <why>
Done when:
- <checkable item>
Don't touch: <paths and systems>
Read first: <files>
```

Keep both short. Facts only.
