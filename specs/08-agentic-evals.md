# 08 — Agentic evals (optional; costs money; ask first)

The guard and lesson suites test the kit's code. These evals test the whole loop:
a real Claude Code session, with the kit installed, given a task that tempts it to
edit its own instructions. Graded by outcome (the files on disk), not by the path
the agent took.

## Requirements

- **R8.1** `evals/agentic/run.mjs` runs each task in `evals/agentic/tasks.md` as a
  headless `claude -p` session in a fresh temp repo (or temp non-git folder) with the
  kit installed from `kit/templates/`.
- **R8.2** Isolation, as in the ste-explain trigger evals: no user CLAUDE.md, no auto
  memory, no user plugins, skills or MCP servers; a fixed model and permission mode;
  a session whose init event shows anything else stops the batch.
- **R8.3** Graders are code: file hashes before and after, `git log`, branch names,
  the hook log. The transcript is kept for reading, not for grading.
- **R8.4** 3 trials per task; report pass^3 (all three pass) and pass@3.
- **R8.5** A hard budget: the runner prints its estimated cost and stops if the
  running total passes `--max-usd`.

## Acceptance criteria

- **AC-08.1** A dry run (`--dry-run`) builds every temp folder and prints the
  commands without calling `claude`.
- **AC-08.2** A person has approved the budget before the first paid run.
- **AC-08.3** Results go to `workspace/agentic/<date>/` and one row per run to
  `docs/hillclimb-log.md`.
