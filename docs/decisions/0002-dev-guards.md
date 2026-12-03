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
- A Stop hook, `scripts/dev/stop-gate.mjs`, runs `.claude/verify`. *Amended 2026-12-02
  (AC-03.3, maintainer's decision):* this repo now runs the kit's Stop gate,
  `kit/bin/stop-verify.mjs`, with its defaults (`npm run verify`, 300 s); the dev gate
  and `.claude/verify` are removed.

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

## Amended 2026-12-01 (kickoff step 0)

Checked against a maintainer's user-level setup and the docs
(`docs/research/claude-code-precedence.md`). Changes to the rules above:

- Shell rules now exist for both shell tools. A `Bash(...)` rule does not cover the
  PowerShell tool, so every `ask` and `deny` shell rule has a `PowerShell(...)` twin.
- `ask` also covers what runs the gate: `scripts/dev/**`, `package.json`, `.github/**`.
- `ask` also covers user-level instruction and config files (`~/.claude/CLAUDE.md`,
  settings, skills, agents, commands, hooks, rules; `~/.cursor`, `~/.grok`). Remove
  these rules when the kit's own guard is installed at user level (spec 04).
- Seen live: an edit to a holdout file is refused by the `deny` rule with a generic
  message, and the hook's reason is not shown. The hook's holdout branch is the
  backstop if that rule is ever removed.

## Amended 2026-12-02 (sprint 02, AC-02.9)

The lessons rule moved from `scripts/dev/protect-harness.mjs` to the kit's own guard,
`kit/bin/guard-instructions.mjs`, which `.claude/settings.json` now runs beside the dev
hook on Edit, Write and NotebookEdit. The dev hook keeps only the holdout rule. The
guard is registered without `"onFailure": "block"` for now: that field needs Claude
Code v2.1.295, and this machine runs 2.1.292. Add it after upgrading.

## Amended 2026-12-03

This machine runs Claude Code 2.1.334 (`claude --version`). The guard's entry in
`.claude/settings.json` now sets `"onFailure": "block"` (maintainer).
