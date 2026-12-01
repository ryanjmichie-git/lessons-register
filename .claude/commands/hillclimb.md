---
description: Run n climbs on a hill per hillclimb/program.md — one change, measure, keep or discard, log
argument-hint: "[n] [hill: A|B]"
disable-model-invocation: true
---

!`git status --short --branch`

Read `hillclimb/program.md` in full, then run $ARGUMENTS climbs (default: 3 climbs on
Hill A). Hill B costs money: confirm the budget with me before you start it.

Follow the program exactly: only the editable file changes; one change per climb;
commit, measure, then keep or `git reset --keep HEAD~1`; log every try to the
untracked TSV in `workspace/`; never edit `evals/`, `specs/`, `hillclimb/` or
`kit/test/`. Do not stop to ask whether to continue until the stop rules say so.

At the end: spawn `evaluator` to run holdout with `--quiet`, append one row per climb
to `docs/hillclimb-log.md`, run `npm run verify`, and show me the log rows and the
before → after score.
