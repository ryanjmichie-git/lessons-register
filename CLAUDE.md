# lessons-register — dev guide

The product is the kit in `kit/`: guards that keep coding agents from editing their
own instruction files (CLAUDE.md, AGENTS.md, skills, settings), plus a lessons
register that agents can only propose to and a person approves. Everything else in
this repo exists to specify, measure and improve the kit. `specs/` is the contract:
read `specs/00-product.md` before you change anything in `kit/`.

The design rule behind the kit, and behind this repo: **every guard lives outside the
file it protects.** Instructions are context; hooks, checks and CI are enforcement.

@lessons/team-lessons.md

## Commands

- `npm run verify` — the gate: harness lint, every `*.test.mjs`, and the eval suites
  listed in `evals/gate.json`. The Stop hook runs it; a turn cannot end red.
- `npm run evals -- --suite guard|lessons|all [--split dev|holdout] [--json workspace/x.json]`
- `node scripts/dev/check-harness.mjs` — agents, commands, specs, eval files are well-formed
- `/kickoff` — first session only. `/sprint NN` — build one spec. `/eval` — measure.
  `/hillclimb [n]` — climb a suite. `/redteam <target>` — propose new eval cases.
  `/repo-handoff` — write HANDOFF.md and NEXT_SESSION.md. `/commit-push-pr` — ship a branch.

Windows first: every script is Node 24 with no dependencies, so the same command
works in PowerShell, cmd and Git Bash. Do not add `.sh` scripts.

## Workflow: spec → contract → build → evaluate → climb

1. **Specs change deliberately**, never as a side effect of an edit. If a spec is
   wrong, stop and say so; do not bend it to excuse a failing eval.
2. **Plan first.** Every sprint starts in plan mode and writes a contract to
   `harness/sprint-NN-contract.md` (template in `harness/templates/`). Wait for approval.
3. **Verify loop.** Write the test before the fix. Run `npm run verify` before you
   say anything is done. Report only what the diff and verify show.
4. **The writer never grades its own work.** At sprint end, the `evaluator` subagent
   grades in a fresh context against `evals/criteria.md`.
5. **Evals.** Dev cases are for building; holdout cases are sealed (see Hard rules).
   A suite joins `evals/gate.json` only when its sprint passes; from then on it is a
   regression test and must stay at 100%.
6. **Climbs** follow `hillclimb/program.md`: one change at a time, keep only what
   improves the score, log every climb in `docs/hillclimb-log.md`.
7. **Simplest thing that passes.** Prefer deleting a line to adding one. Every rule
   here encodes something the model can't yet do alone; drop rules that stop earning
   their place (say so in HANDOFF.md first).
8. **This workflow is the process.** If a plugin or personal skill brings its own
   (brainstorm docs, plan files, worktrees, code review, branch finishing), the steps
   above win: the plan is the sprint contract in `harness/`, the review is the
   `evaluator`, the branch is `feature/NN-<slug>` in this checkout.

## Hard rules

- The repo is public. Never name the person or company this is built for, or any
  private individual, in any file or commit. Describe users by role.
- Zero dependencies, in `kit/` and in the harness: Node 24 built-ins only.
- Never edit `evals/**/holdout.jsonl` (denied). In the main session, never read holdout
  case contents; run holdout only with `--quiet` (counts and IDs). Add new cases
  through `evals/proposed/`; a person promotes them.
- Never weaken a check, a test or an eval to get past it. Solve bootstrap problems by
  ordering commits, and write an ADR in `docs/decisions/`.
- Before you encode how a tool behaves (hook fields, file locations, what Cursor or
  Codex loads), confirm it in that tool's current docs. Use the `docs-researcher`
  subagent; it writes cited notes to `docs/research/`. Never rely on memory for this.
- Never run the kit's installer against a real home folder. Tests use temp folders.
- Do not edit anything under `~/.claude`, `~/.cursor`, `~/.grok` or in other repos;
  read them only when KICKOFF.md step 0 asks. Exception: the plan and memory files
  Claude Code itself keeps under `~/.claude`.
- Ask first before: any push, opening or merging a PR, creating the GitHub repo,
  changing repo settings, any headless `claude -p` run or other paid agent run.

## Layout

| Path | What it is |
| --- | --- |
| `kit/` | The product. Only files an adopter copies or runs. |
| `specs/` | The contract: `00-product.md`, one spec per component, `success-criteria.md`. |
| `evals/` | Case files, the runner, the grading rubric, the gate list. See `evals/README.md`. |
| `hillclimb/program.md` | How a climb runs. Log: `docs/hillclimb-log.md`. |
| `harness/` | Sprint contracts and eval reports (files are the handoff between agents). |
| `scripts/dev/` | Dev-only hooks and the harness lint. Not shipped. |
| `docs/` | Best practices this repo follows, ADRs, research notes, the climb log. |
| `lessons/team-lessons.md` | This repo's own lessons register (imported above). |

## Lessons

When something goes wrong that a future session should avoid, propose a one-line
lesson under "Proposed lessons" in your report or in HANDOFF.md, with a source a
teammate can open. Never edit `lessons/team-lessons.md` outside a `lesson/*` branch:
the PreToolUse hook denies it. A lesson that recurs becomes a check.

## Repo etiquette

- Branch `main`. Work on `feature/NN-<slug>` per spec; lesson edits on `lesson/<slug>`.
- Conventional commit subjects: `feat:`, `fix:`, `test:`, `eval:`, `docs:`, `chore:`.
  Small commits. Say which subagents did the work.
- `workspace/` is disposable and gitignored: eval JSON, climb arms, transcripts.
- End each session with `/repo-handoff`.
