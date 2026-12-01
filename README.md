# lessons-register

**Status: scaffold.** The kit is not built yet. This README is replaced in sprint 7
(spec 07) with the adopter guide.

## What this will be

A small, dependency-free kit that keeps coding agents from editing their own
instruction files (CLAUDE.md, AGENTS.md, skills, rules, settings) without a person's
say-so, and a lessons register that agents can only propose to. It works in
Claude Code first, on Windows first, in a repo or in a folder without git.

The rule behind it: **every guard lives outside the file it protects.**

1. **In the session:** a PreToolUse hook decides before an edit lands.
2. **Before the turn ends:** a Stop hook runs the checks, including the lesson check.
3. **Before merge:** CI and CODEOWNERS, which also catch agents that run in the cloud.

It grows out of the lessons register in
[cursor-agent-swarm](https://github.com/ryanjmichie-git/cursor-agent-swarm), with the
gaps a later review found closed.

## How it is built

Spec → contract → build → independent evaluation → hill-climb, in Claude Code.

| Start here | |
| --- | --- |
| `KICKOFF.md` | The first session, step by step (`/kickoff`). |
| `CLAUDE.md` | The dev guide every session loads. |
| `specs/` | The contract: product, eight component specs, success criteria. |
| `evals/` | 62 guard cases and 24 lesson-check cases, graded by code, with a sealed holdout split. |
| `hillclimb/program.md` | How a climb runs, after Karpathy's autoresearch. |
| `docs/BEST-PRACTICES.md` | What this repo takes from Boris Cherny, Andrej Karpathy, Daisy Hollman and Anthropic's engineering posts. |

Requirements: Node 24 and git. No packages to install.

```
npm run verify     # harness check, tests, graduated eval suites
npm run evals      # all eval suites (exit 3 until the kit exists)
```
