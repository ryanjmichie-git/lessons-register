# Handoff

Date: 2026-12-01. Session: scaffold built outside Claude Code (in a Claude chat), from
the kickoff prompt for the lessons-register kit, Ryan's ste-explain and agent-harness
conventions, and current docs. No kit code exists yet.

## Built

- First commit: the dev harness, the specs, the evals and the runner.
  - `CLAUDE.md` (dev guide, imports `lessons/team-lessons.md`), `KICKOFF.md`, `README.md`.
  - `specs/00`–`08` and `success-criteria.md`: the kickoff prompt turned into numbered
    requirements (R) and acceptance criteria (AC).
  - `evals/`: guard suite (dev 45, holdout 17), lessons suite (dev 17, holdout 7),
    `run.mjs`, `criteria.md`, `gate.json` (empty), `proposed/` with two open
    questions, `agentic/tasks.md` (spec only).
  - `.claude/`: settings (permissions, a PreToolUse dev hook, a Stop gate), five
    subagents (evaluator, red-teamer, docs-reviewer, code-simplifier,
    docs-researcher), seven commands (kickoff, sprint, eval, hillclimb, redteam,
    handoff, commit-push-pr), `verify`.
  - `scripts/dev/`: `protect-harness.mjs`, `stop-gate.mjs`, `check-harness.mjs`.
  - `tests/`: 16 tests for the runner, the dev hooks and the harness lint.
  - `docs/`: `BEST-PRACTICES.md`, ADRs 0001–0002, research index, climb log.
  - `.github/workflows/verify.yml`: windows-latest and ubuntu-latest, Node 24.

## Test status at the first commit

```
npm run verify
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
# tests 16, pass 16, fail 0
evals gate: no suites have graduated yet (evals/gate.json is empty).
```

The scaffold was tested with Node 22 in a Linux container, not yet on Node 24 or
Windows. `/kickoff` step 1 re-runs it on the real machine.

## Decisions

- The product lives in `kit/`, the harness at the root (ADR 0001).
- Dev guards: permission rules for paths, one hook for the branch-aware lessons rule,
  a Stop gate on `.claude/verify` (ADR 0002).
- No planner or generator subagents. The main session plans (plan mode, contract) and
  builds; only grading, red-teaming, docs review, simplifying and research are split
  off. Reason: Anthropic's harness post drops components newer models no longer need;
  the writer still never grades itself.
- Eval cases were checked for solvability with a throwaway reference guard and
  reference check (about 40 lines each, not committed): every case passes under one
  consistent policy. The builder starts from scratch.
- The lessons suite run against cursor-agent-swarm's check scores 12/17 with five
  critical misses (L-03, L-07, L-12, L-16, L-17): the two review gaps, reproduced.
- Commands stay in `.claude/commands/` (Ryan's convention in ste-explain) rather than
  skills; none of them needs supporting files.
- `CLAUDE.md` names no person or company; the specs describe users by role.

## Artifacts

- `specs/00-product.md` — start here for the product.
- `evals/README.md` — suites, splits, scoring.
- `hillclimb/program.md` — the climb loop.

## Proposed lessons

None yet.

## What's next

1. `/kickoff`: reconcile with `~/.claude`, baseline on Windows with Node 24, create the
   GitHub repo (ask first), then `/sprint 01`.
2. Sprints 1–7 in the order in `specs/00-product.md`.
3. Later: package the kit as a Claude Code plugin (hooks plus the skill); the
   paired-replay experiment (Hill C).
