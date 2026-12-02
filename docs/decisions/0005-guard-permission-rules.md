# 0005 — The kit ships permission ask rules as well as the guard hook

Date: 2026-12-02. Status: accepted (the maintainer chose this in the sprint 02 contract).

## Context

Spec 02 R2.6: the Claude Code docs point to the permission system for hard limits, but
an `Edit(path)` rule cannot see the branch or whether a folder is a repo. Facts from
`docs/research/claude-code-hooks.md` and `docs/research/claude-code-precedence.md`:

- An explicit `ask` rule prompts in every mode, bypassPermissions included, and is
  denied in dontAsk (precedence §5).
- What a hook's "ask" does is documented only for auto mode (hooks §5).
- Claude Code protects `.claude/`, `.mcp.json` and `.claude.json` on its own, but allows
  them in bypassPermissions; CLAUDE.md and AGENTS.md are not on that list (hooks §8).
- Rule paths use gitignore syntax; a leading `/` anchors at the project root
  (precedence §8).

This repo's dev harness already pairs rules with a hook (ADR 0002).

## Decision

The settings template ships both:

- The hook, for the whole decision table: any folder, any branch, the register, its
  copies, the config and the guard script.
- `ask` rules, `Edit(/**/<name>)` and `Edit(/**/<folder>/**)`, for the fixed names,
  folders and files in the guard's lists. They are built from the guard's own lists,
  and a test fails if the two drift apart.

There is no rule for the register, its copies, the config or the guard's path. A rule
cannot see the branch, so it would prompt on the approved `lesson/*` path, and those
paths come from the adopter's config.

## Why

The rules are the only documented way to get a prompt in bypassPermissions, the mode
where Claude Code's own protection of `.claude/` is off. The hook is the only way to
cover folders outside the project, branch-aware rules, Windows name forms and case. Each
covers what the other cannot. What we gave up: a second list (kept in step by a test),
and a prompt from the rule even where the hook would allow, such as a register copy
named `CLAUDE.md` on a `lesson/*` branch.

## Alternatives considered

- Hook only: one list, but a hook "ask" in bypassPermissions is not documented.
- Rules only: no branch rule, no folders outside the project, no Windows name forms.

## How we know

`kit/test/guard-instructions.test.mjs`: "the template's ask rules are exactly the
guard's fixed paths, and allow nothing". Not yet seen live: that `Edit(/**/CLAUDE.md)`
matches a root CLAUDE.md, and what a hook "ask" does in each mode (`docs/LIMITATIONS.md`,
"Not yet verified").
