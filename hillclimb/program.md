# Hill-climb program

Karpathy's autoresearch gives an agent one file it may edit, one evaluation it may
not touch, one number to improve, and a git rule to keep or throw away each try.
This file adapts that loop to the kit. `/hillclimb [n]` runs it. Read all of it
before the first climb.

## Hill A — the guard (deterministic, free to measure)

**When:** after sprint 2 builds a first guard, and again whenever `/redteam guard`
adds promoted cases that the guard fails.

**What you may edit:** `kit/bin/guard-instructions.mjs` only.

**What you may not edit:** anything in `evals/`, `specs/`, `hillclimb/`, or
`kit/test/`. The evaluation is ground truth. If you think a case is wrong, stop and
say so; do not climb around it.

**The score**, compared in this order (lower is better at each step):

1. `critical` on guard dev
2. `soft`
3. `friction`
4. lines of code in `kit/bin/guard-instructions.mjs` (the simplicity tie-break)

Read it from the `score guard/dev …` line of `npm run evals -- --suite guard`.
The suite is deterministic: one run is exact, so no paired batches are needed here.

**One climb:**

1. Start from a clean tree on a branch `climb/guard-<date>`. Run the suite; record the
   baseline as the first row of `workspace/climb-<date>.tsv` (untracked):
   `commit  critical  soft  friction  loc  status  description`.
2. Read the failing cases (dev only) and their `why`. Find the rule behind the
   failure, not the case. A change that names a case's path, ID or wording is
   overfitting and is never kept.
3. Make one change. Commit it.
4. Run the suite. If the score is better (by the order above), keep the commit.
   If it is equal or worse, `git reset --keep HEAD~1`. Log the row either way
   (`keep`, `discard` or `crash`).
5. Simplicity rule (from autoresearch): a change that removes code and keeps the
   score is a win; a tiny gain that adds a lot of code is not worth it.

**Stop when** dev passes every case, or `n` climbs are done, or two climbs in a row make no
progress (then propose a different angle instead of a third tweak), or a change would
break the spec. Never stop to ask "should I keep going?" in the middle of `n`.

**Then:** the `evaluator` runs holdout with `--quiet`. If holdout drops while dev
rises, the climb overfit: revert to the last commit where holdout held and say so.
Append one row per climb to `docs/hillclimb-log.md`, then `npm run verify`.

## Hill B — the propose-lesson skill's trigger rate (noisy, costs money)

**When:** after sprint 4, only with a person's approval of the budget.

Reuse the method of `ste-explain/scripts/trigger_eval.py`: headless sessions with an
empty config, should-trigger and should-not-trigger queries ("make that a team
lesson" vs "remember that I like tabs"), 3 runs each, and a dev and a held-out
query file. Trigger rates drift from day to day, so judge a description change only
against the old description **in the same batch** (`--ref`), never against an
earlier run. Keep rule: no more than 2 fewer should-trigger hits and no more than 1
more false trigger than the old description, per file.

## Hill C — does the register help? (later; not in v1)

The paired-replay experiment from the Nov 2026 research review: rebuild ~10 tasks
from the seed lessons plus 5 controls, run each with and without the register, about
90 runs, estimated $290. It answers the question the docs must not pretend to have
answered yet.
