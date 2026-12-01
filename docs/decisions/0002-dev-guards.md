# 0002 — The dev harness guards itself with permission rules and one small hook

Date: 2026-12-01. Status: accepted.

## Context

The harness has files the building agent must not reshape: the holdout split (the
test it is graded on), the specs (the contract), the rubric, the climb program, the
gate list, CLAUDE.md and `.claude/`. It also has its own lessons register. The
Claude Code docs say instructions are context, not enforcement, and to use the
permission system for hard limits.

## Decision

- Permission rules in `.claude/settings.json`: `deny` for `evals/**/holdout.jsonl`;
  `ask` for CLAUDE.md, `.claude/**`, `specs/**`, `evals/criteria.md`, `evals/gate.json`
  and `hillclimb/program.md`; `ask` for pushes, PRs, repo settings and `claude` runs.
- One dev hook, `scripts/dev/protect-harness.mjs`, for what a path rule cannot see:
  the lessons register may change only on a `lesson/*` branch.
- A Stop hook, `scripts/dev/stop-gate.mjs`, runs `.claude/verify`.

## Why

Path-based limits belong in the permission system, which Claude Code enforces. A
hook adds only the branch-aware rule. This is also the first worked answer to the
question the kit's docs must answer (R2.6): permission rules for paths, hooks for
context, instructions for judgment.

## Alternatives considered

- Instructions only ("never edit holdout"): that is the failure mode the kit exists
  to fix.
- One big dev hook for everything: duplicates the permission system and is harder to
  audit.

## How we know

`tests/dev-hooks.test.mjs`; `scripts/dev/check-harness.mjs` checks that every hook
script exists.
