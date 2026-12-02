# Kickoff (first session only)

Run `/kickoff`, or paste this file. Effort: high. Plan mode first: yes.

The goal of the project is in `specs/00-product.md`; this file only gets the first
session from a fresh clone to an approved sprint-1 contract.

## Step 0 — Reconcile with my user-level setup (read-only)

I keep personal Claude Code settings, agents, skills and hooks at user level. This
repo must not repeat them or fight them. Read, without editing:
`~/.claude/CLAUDE.md`, `~/.claude/settings.json`, and the folders `~/.claude/agents/`,
`~/.claude/commands/`, `~/.claude/skills/`, `~/.claude/rules/` and any hook scripts
they register. Then give me a table:

| Topic | User level says | This repo says | Recommendation |

Cover at least:

1. **Stop hooks.** If a user-level Stop hook already runs verify (or forces a
   HANDOFF.md rewrite), recommend removing this repo's Stop entry (the kit gate,
   `kit/bin/stop-verify.mjs`) so verify does not run twice, or keeping both and why
   (`docs/stop-gate.md`, "Run verify once, not twice").
2. **Duplicated rules.** Anything in this repo's `CLAUDE.md` that my user-level
   CLAUDE.md or rules already say. User level wins for personal preferences; this
   repo wins for project rules.
3. **Agents and commands with the same name** at both levels, and which one loads.
4. **Permissions** that conflict (an allow here that is an ask or deny there, or the
   reverse).
5. **Anything at user level this repo should adopt**, such as a convention I
   standardized in the last two months that the scaffold missed.

If `/doctor prompt-audit` is available, run it and add its findings. Propose the
edits to this repo's `.claude/` and `CLAUDE.md`. **Wait for approval** before any edit.

## Step 1 — Baseline

1. `npm run verify` — expect: harness check ok, all tests pass, "no suites have
   graduated yet".
2. `npm run evals` — expect exit 3, "target not built yet", for both suites. That is
   correct: the kit does not exist yet.
3. If `cursor-agent-swarm` is on this machine, point the lessons suite at its check:
   `npm run evals -- --suite lessons --check <path>/bin/check-lessons.mjs --lessons-path .grok/rules/team-lessons.md`.
   Expect 12/17 with five critical misses (L-03, L-07, L-12, L-16, L-17). Those are
   the review's two gaps. If the number differs, stop and tell me.
4. Run `/hooks` and confirm the PreToolUse and Stop entries from `.claude/settings.json`
   are listed. Then test the dev guard live: ask to add a line to
   `lessons/team-lessons.md` on `main` (expect a deny that points to a `lesson/*`
   branch), and ask to edit `evals/guard/holdout.jsonl` (expect a deny). Undo nothing;
   nothing should have changed. If a hook did not fire, stop and tell me.
5. Read `docs/BEST-PRACTICES.md`, `evals/README.md` and `hillclimb/program.md`.

## Step 2 — GitHub

Ask me: repo name (default `lessons-register`) and public or private (it will be
public once the kit is done). Only after my answer: `gh repo create` and push `main`.

## Step 3 — Sprint 1

Run `/sprint 01`. Stop at the contract and wait for approval.

## Ground rules for every session (also in CLAUDE.md)

- Never name the person or company this is built for, in any file or commit.
- Never edit holdout files, specs, the rubric or the gate list without my approval.
- Confirm tool behavior in current docs (`docs-researcher`) before you encode it.
- Ask before any push, PR, repo setting, or paid `claude -p` run.
- End with `/repo-handoff`.
