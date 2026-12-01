---
description: Spawn the red-teamer on one target and review the eval cases it proposes
argument-hint: "[guard|lessons|install|ci|docs]"
---

Spawn the `red-teamer` subagent with target `$ARGUMENTS`. When it returns:

1. Run `node scripts/dev/check-harness.mjs` (proposed files must parse).
2. Show me a table of its proposed cases: ID, what it probes, expected decision, what
   the current code does, and whether the label could be disputed.
3. Recommend which to promote to dev, which to holdout, and which to drop. Do not move
   any case yourself; I promote them (holdout by hand).
