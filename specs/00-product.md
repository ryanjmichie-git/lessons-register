# 00 — Product: the lessons-register kit

This is the product contract. Change it deliberately; never bend it to excuse a
failing eval. Component specs 01–08 refine it.

## Problem

Coding agents load instruction files (CLAUDE.md, AGENTS.md, skills, rules, agent
definitions, settings) at the start of every session, and they can also edit them.
An agent that rewrites its own instructions, by accident while "tidying up" or
because a prompt told it to, changes every later session, often without anyone
noticing. A common failure: an agent rewrites the root CLAUDE.md of a workspace
folder that is not a git repo, so there is no diff to review and no history to
restore.

The usual defense is a rule inside the file ("confirm twice before you edit this
file"). That rule is context, not enforcement: the model can ignore it, and an edit
can delete it together with the file. Claude Code's own docs say instruction files
"aren't enforced configuration" and point to PreToolUse hooks to block an action.

Teams also want agents to learn from mistakes: add a line to CLAUDE.md each time
the agent gets something wrong. Without a gate, that loop is an attack surface too:
whatever can add a lesson can change behavior for everyone who pulls.

## Users

| ID | User | Needs |
| --- | --- | --- |
| U1 | Solo builder, Windows first, uses Claude Code and Cursor (renamed the Grok Build desktop app on 30 Nov 2026). Some instruction files live in repos, some in folders without git (a workspace, the user profile). Writes specs; keeps an honest limitations doc. | Protection in every folder, setup in minutes, no dependencies. |
| U2 | Small team sharing a repo. | Mistakes become shared lessons that a person reviews; every teammate gets them on the next pull. |
| U3 | Lead or reviewer. | Approves lessons by pull request; CI catches what local hooks miss, including agents that run in the cloud. |

## Principle

**Every guard lives outside the file it protects**, in three layers:

1. **In the session:** a PreToolUse hook decides before an edit lands (spec 02).
   It works in any folder, git or not, and at user level (spec 04).
2. **Before the turn ends:** a Stop hook runs the verify command, which includes
   the lesson check (specs 01, 03).
3. **Before merge:** CI and CODEOWNERS (spec 06). For agents that run in the cloud,
   this may be the only layer that runs.

Recovery sits under all three: git in a repo, or a local file-history tool in a
folder without git. The kit does not do recovery; the docs say where to get it.

## Goals

- **G1** No edit to an instruction file goes through in Claude Code without a
  person's confirmation, in a repo or not.
- **G2** The lessons register changes only through: propose → `lesson/*` branch →
  pull request → a person approves.
- **G3** Same behavior on Windows, macOS and Linux. Setup in 5 minutes, for a repo
  or for a user profile.
- **G4** Honest: every gap is in `docs/LIMITATIONS.md`, and every claim about a tool
  cites that tool's docs.

## Non-goals (v1)

Parsing shell commands (layers 2 and 3 cover shell writes in a repo). Grok support: grok.com chat and the Grok Build terminal app.
The Grok Build desktop app is Cursor renamed, and the specs cover it as Cursor
(`docs/research/cursor-grok-build.md`).
Role- or path-scoped lessons. Per-lesson metadata. Measuring whether lessons help
(the paired-replay experiment is a later project). A GUI. Any dependency.

## Product layout

```
kit/
  bin/            check-lessons.mjs, guard-instructions.mjs, stop-verify.mjs,
                  install-guard.mjs, and any helper a spec adds
  test/           *.test.mjs for everything in bin/ (node:test)
  templates/      files an adopter copies: claude/settings.json, claude/skills/
                  propose-lesson/, cursor/..., github/workflows/verify.yml,
                  github/CODEOWNERS, lessons/team-lessons.md
```

Adopter-facing docs live at the repo root (`README.md`, `docs/`), per spec 07.
Optional adopter config: `.lessons-register.json` at the adopter's repo root, shared
by every kit script: `{ "lessonsPath", "copies", "verify", "verifyTimeoutSeconds",
"baseBranch", "guardPath" }`. Defaults: `lessons/team-lessons.md`, `[]`, `npm run verify`,
`300`, `main`, and the running guard's own path.

## Requirements

- **R0.1** `kit/` holds only files an adopter copies or runs. Nothing in `kit/`
  imports or mentions `scripts/dev/`, `evals/`, `harness/` or `specs/`.
- **R0.2** Node 24 built-ins only. No `dependencies` or `devDependencies`.
- **R0.3** Every kit script works when run as `node <path>` from PowerShell, cmd,
  Git Bash, macOS and Linux shells, with paths that contain spaces.
- **R0.4** Every kit script has `node:test` tests in `kit/test/`, named `*.test.mjs`
  so `npm run verify` finds them.
- **R0.5** Hooks never print an "allow" decision. "Allow" in Claude Code skips the
  permission prompt; the kit only ever adds caution, so "no decision" is its allow.

## Milestones (sprint order)

| Sprint | Spec | Suite that graduates into `evals/gate.json` |
| --- | --- | --- |
| 1 | 01 Lesson check | `lessons` |
| 2 | 02 Guard hook | `guard` |
| 3 | 03 Stop gate | — (unit tests) |
| 4 | 05 Tool loading and the propose-lesson skill | — |
| 5 | 04 User-level install | — |
| 6 | 06 GitHub enforcement | — |
| 7 | 07 Docs and release | — (docs-reviewer) |
| 8 | 08 Agentic evals (optional, costs money, ask first) | `agentic` (report only) |

## Acceptance criteria

- **AC-00.1** `kit/` meets R0.1: a test greps `kit/` for the four dev folder names and finds none.
- **AC-00.2** `package.json` has no dependency fields, and a test confirms every
  `import` in `kit/` starts with `node:` or `.`.
- **AC-00.3** `npm run verify` passes in CI on windows-latest and ubuntu-latest.
- **AC-00.4** `specs/success-criteria.md` reports a count for every criterion.
