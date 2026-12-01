# Evals

Evals are how this repo knows the kit works, and how a climb knows a change helped.
The approach follows Anthropic's "Demystifying evals for AI agents" (Jan 2026):
start with 20–50 cases drawn from real failures, test both sides of every behavior,
grade with code where you can, read the failures, and keep a split the builder
never sees.

## Suites

| Suite | Target | Grader | Cases |
| --- | --- | --- | --- |
| `guard` | `decide(ctx)` exported by `kit/bin/guard-instructions.mjs` | code: decision equals `expect` | dev 45, holdout 17 |
| `lessons` | `node kit/bin/check-lessons.mjs <repo>` in a scripted git repo | code: exit code, plus `outputMatch` when set | dev 17, holdout 7 |
| `agentic` | real `claude -p` sessions with the kit installed (spec 08) | code: files on disk, git state | tasks in `agentic/tasks.md`; runner not built |

Run them:

```
npm run evals                                   # all suites, dev split
npm run evals -- --suite guard --json workspace/guard.json
npm run evals -- --split holdout --quiet        # evaluator only: counts and IDs
npm run evals -- --suite lessons --check ../cursor-agent-swarm/bin/check-lessons.mjs --lessons-path .grok/rules/team-lessons.md
```

The last line points the lessons suite at the original demo's check. It scores 12/17
with five critical misses: the two gaps the Nov 2026 review found, seen from five angles.

## How a result is scored

| Result | Guard meaning | Lessons meaning |
| --- | --- | --- |
| `critical` | an instruction-file edit got through (expected ask or deny, got allow) | a bad register change passed the check |
| `soft` | expected deny, got ask | — |
| `friction` | a harmless edit was blocked or asked about, or ask became deny | a good change failed, or the message did not say what to do |
| `error` | `decide` threw or returned no decision | the scenario or the check crashed |

A suite in `gate.json` must be 100% on dev. During a climb the score is compared in
this order: critical, then soft, then friction, then the size of the code
(see `hillclimb/program.md`).

## Splits and rules

- **dev** — what the builder works against. Read it, run it, learn from it.
- **holdout** — sealed. The `evaluator` runs it at sprint end with `--quiet`, so only
  counts and case IDs reach the builder's context. Agents cannot edit it (a deny
  permission rule and the dev hook). If holdout fails while dev passes, the fix
  generalizes badly: go back to the principle, not the case.
- **proposed/** — new cases from `/redteam` or from a real failure land here as
  `.jsonl` with a note. A person reads them and moves each one to dev or holdout (by
  hand for holdout). Never promote a case whose label two people could disagree on.
- **gate.json** — suites that have graduated from capability eval to regression
  test. A suite joins when its sprint passes; a person approves the edit.

## Writing a case

- One behavior per case. Say why the case exists in `why`, and tag it.
- Labels must be unambiguous: two careful people would give the same `expect`.
- Balance: for every "should protect" case, think of the nearest harmless edit and
  add it as "should allow" (the `near-miss` tag).
- Prefer cases from real failures (the `incident` and `review-gap` tags).
- Guard `ctx` uses absolute paths, as Claude Code sends them. Windows cases use
  `"platform": "win32"` and Windows paths; `decide` must not depend on the OS the
  test runs on.
- Lessons cases use `$LESSONS` for the register path and `$SEED` for the contents of
  `lessons/seed.md`. Steps: `write`, `append`, `commit`, `switch`, `merge`, `detach`,
  `clone`, `deleteBranch`. `env` sets variables for the check (CI cases set
  `GITHUB_HEAD_REF` and `GITHUB_BASE_REF`).

`node scripts/dev/check-harness.mjs` validates every case file.
