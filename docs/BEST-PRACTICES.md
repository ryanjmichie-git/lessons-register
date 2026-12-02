# Practices this repo follows, and where they come from

Each row names a practice, its source, and the file in this repo that applies it.
Sources were read on 2026-12-01. Where a source is a summary of a talk rather than
the speaker's own words, it says so.

## Boris Cherny (creator of Claude Code)

| Practice | Where it lives here |
| --- | --- |
| Give Claude a way to verify its work; he calls it the most important tip and says it can "2-3x the quality" of results. | The Stop hook runs `npm run verify` (the kit's `kit/bin/stop-verify.mjs`); every sprint is test-first. |
| Start most sessions in plan mode; iterate on the plan, then let it build. | `/sprint` step 1 writes a contract in plan mode and waits for approval. |
| One shared CLAUDE.md in git; add to it each time Claude makes a mistake ("compounding engineering"). His was about 2.5k tokens. | `CLAUDE.md` stays short and imports `lessons/team-lessons.md`; lessons are proposed, then approved. The kit makes this loop safe. |
| Slash commands for inner-loop workflows, checked into git, with inline bash that pre-computes state. | `.claude/commands/`; `/sprint`, `/repo-handoff` and `/commit-push-pr` inject `git status` with `` !`…` ``. |
| Subagents for repeated workflows, such as a code simplifier and a verifier. | `.claude/agents/code-simplifier.md`, `.claude/agents/evaluator.md`. |
| Pre-allow safe commands in shared settings instead of skipping permissions. | `.claude/settings.json` `permissions.allow`; pushes and paid runs are `ask`. |
| For long tasks, use a Stop hook for more deterministic verification. | `kit/bin/stop-verify.mjs` (spec 03), which this repo runs as its own Stop hook. |

Sources: [InfoQ, Jan 10, 2026](https://www.infoq.com/news/2026/01/claude-code-creator-workflow);
[a gist of his Jan 3, 2026 thread](https://gist.github.com/changtimwu/48a6daaa6d8343174a5b8a2eab60a70d) (secondary).

## Andrej Karpathy (autoresearch, Mar 2026)

| Practice | Where it lives here |
| --- | --- |
| The agent edits one file; the evaluation and data prep are read-only. | `hillclimb/program.md`: only `kit/bin/guard-instructions.mjs` changes; `evals/` is off-limits; holdout is denied by settings. |
| One number to improve, a fixed budget per try, keep the commit if it improves and reset if not. | Hill A: critical → soft → friction → lines of code; `git reset --keep HEAD~1` on a discard. |
| Log every try, including crashes, to an untracked TSV. | `workspace/climb-<date>.tsv`; one summary row per climb in `docs/hillclimb-log.md`. |
| Simplicity criterion: a deletion that keeps the score is a win; a tiny gain that adds ugly code is not. | The score's last tie-break is lines of code; `code-simplifier` runs after every passing sprint. |
| Do not stop to ask "should I keep going?" once the loop starts. | `/hillclimb` runs `n` climbs without asking, inside the program's stop rules. |

Source: [karpathy/autoresearch, program.md](https://github.com/karpathy/autoresearch).

## Daisy Hollman (Claude Code team, plugins and agent design)

| Practice | Where it lives here |
| --- | --- |
| The context window is the core primitive; don't churn it. | A short, stable CLAUDE.md; noisy work (eval runs, research, review) goes to subagents that return a summary. |
| Skills are lazy system prompts: a short description always loaded, the body only when needed. | The kit's propose-lesson skill (spec 05); workflow detail lives in commands, not CLAUDE.md. |
| Hooks are the most scalable abstraction: they act only when relevant. | The whole kit: enforcement in hooks, not in instructions. |
| Plugins bundle four primitives: MCP servers, skills, subagents, hooks. | A natural v2: ship the kit as a Claude Code plugin (see HANDOFF.md, What's next). |
| CLAUDE.md done well; package team knowledge as skills; use auto mode safely. | `CLAUDE.md` under 200 lines; R2.7 documents what "ask" does in each permission mode. |

Sources: [Code w/ Claude London session, May 19, 2026](https://claude.com/code-with-claude/session/ldn-beyond-the-basics-with-claude-code)
(abstract only); [daily.dev summary of her NDC talk](https://daily.dev/posts/how-anthropic-uses-claude-code-agentic-software-engineering-at-scale---daisy-hollman-lwzdz8jka)
(secondary). Her own slides were not available; treat this section as a summary.

## Anthropic engineering

| Practice | Where it lives here |
| --- | --- |
| Start evals with 20–50 cases from real failures; test both sides; grade with code where you can; read transcripts. | `evals/` — 62 guard and 24 lesson cases, tagged `incident`, `review-gap`, `near-miss`. |
| Capability evals start low and become regression tests once they pass. | `evals/gate.json`: a suite joins after its sprint passes and must stay at 100%. |
| Keep the builder away from part of the test set. | The holdout split, run quietly by the evaluator. |
| pass@k vs pass^k for nondeterministic agents. | Spec 08 reports both for the agentic tasks. |
| Separate the generator from the evaluator; tune the evaluator to be skeptical, with few-shot scoring. | `.claude/agents/evaluator.md`, `evals/criteria.md`. |
| Every harness component encodes an assumption about what the model can't do; remove components that stop earning their place. | No separate planner or generator agent: the main session plans and builds; only grading is split off. CLAUDE.md, Workflow 7. |
| CLAUDE.md is context, not enforcement; to block an action regardless of what Claude decides, use a PreToolUse hook. | The product's premise, and `scripts/dev/protect-harness.mjs`. |

Sources: [Demystifying evals for AI agents, Jan 9, 2026](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents);
[Harness design for long-running apps, Mar 24, 2026](https://www.anthropic.com/engineering/harness-design-long-running-apps);
Claude Code docs: [memory](https://code.claude.com/docs/en/memory), [hooks](https://code.claude.com/docs/en/hooks),
[subagents](https://code.claude.com/docs/en/sub-agents), [skills](https://code.claude.com/docs/en/skills),
[permissions](https://code.claude.com/docs/en/permissions).

## The maintainer's own earlier repos

| Convention | Taken from |
| --- | --- |
| CLAUDE.md as a dev guide: the product, commands, a spec → eval → climb workflow, hard rules, etiquette. Grader and red-team subagents that never see the builder's context. A climb log with one row per climb. | `ste-explain` (Nov 2026) |
| Planner / generator / evaluator split, criteria with thresholds and few-shot scores, file handoffs, the simplification principle. | `agent-harness` (Apr 2026) |
| `HANDOFF.md` and `NEXT_SESSION.md`, `.claude/verify`, the lesson check and the Stop gate this kit hardens. | `cursor-agent-swarm` (Oct 2026) |
