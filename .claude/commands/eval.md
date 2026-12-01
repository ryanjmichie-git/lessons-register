---
description: Run the eval suites on the dev split and summarize; no edits
argument-hint: "[guard|lessons|all]"
---

Measure only. Do not edit anything in this command.

1. Run `npm run evals -- --suite <suite> --json workspace/evals-latest.json`, where
   `<suite>` is "$ARGUMENTS", or `all` if that is empty.
2. Show me the score lines and a table of every non-passing case: ID, result,
   expected, actual, and its `why` from the dev file.
3. Group the failures by the rule they point to (not by case), and say in one line
   per group what the rule is.
4. Stop. Fixes belong to `/sprint` or `/hillclimb`.

Holdout runs only when I ask, and only through the `evaluator` subagent with `--quiet`.
