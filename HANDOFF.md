# Handoff

Date: 2026-12-01. Session: kickoff (`/kickoff`) in Claude Code on Windows 11 with
Node 24.14.1. It reconciled the repo with a maintainer's user-level Claude Code
setup, confirmed the baseline, created the private GitHub repo and got the sprint 1
contract approved. No kit code exists yet.

## Built

- `a987ac1` chore: a discarded climb now uses `git reset --keep HEAD~1`.
- `c59243c` docs: CLAUDE.md says this workflow wins over plugin workflows, and what
  "do not touch `~/.claude`" means.
- `5377cb8` docs: `docs/research/claude-code-precedence.md` (docs-researcher).
- `6bacec6` chore: `/handoff` renamed to `/repo-handoff`.
- `c70c11d` chore: the handoff note no longer suggests an effort level.
- `5bebdc4` chore: permission rules for both shell tools; ask before edits to what
  runs the gate and to user-level instruction files; ADR 0002 amended.
- `ddff0be` chore: corrected one comment in `scripts/dev/protect-harness.mjs`.
- `72ac13b` docs: `docs/research/github-actions-refs.md` (docs-researcher).
- `90f8dc3` docs: optional `baseBranch` setting in specs 00 and 01 (approved).
- `3ecda69` test: the original demo's lessons file as a fixture for AC-01.4.
- `92dbc9d` docs: `harness/sprint-01-contract.md`, approved.
- Not in git: `.claude/settings.local.json` (gitignored) turns off one personal
  plugin for this repo, because its hook denies every `gh pr create`.
- GitHub: private repo https://github.com/ryanjmichie-git/lessons-register. `main`
  is pushed through `2a13e13`; CI was green on that push (run 46735804833, 29 s).
  Any later commit is local until the maintainer approves a push.

## Test status

```
npm run verify
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
ℹ tests 16
ℹ pass 16
ℹ fail 0
evals gate: no suites have graduated yet (evals/gate.json is empty).

npm run evals
guard: target not built yet (c:\Users\User\Desktop\lessons-register\kit\bin\guard-instructions.mjs)
lessons: target not built yet (c:\Users\User\Desktop\lessons-register\kit\bin\check-lessons.mjs)
exit=3
```

Live checks on this machine (Claude Code 2.1.333, VS Code extension):

- Both hooks run in exec form. The Stop hook logs to `.claude/logs/stop-gate.log`.
- A lessons edit on `main` was denied by the hook; the message names `lesson/*`.
- A holdout edit was denied by the permission rule with a generic message, not by
  the hook.
- `git reset --keep HEAD~1` in a scratch repo dropped a clean commit, and refused
  (exit 128) when uncommitted work would have been lost.
- The maintainer saw a prompt for an edit under `scripts/dev/`, for
  `gh pr merge --help` through PowerShell, and for an edit to the user-level
  CLAUDE.md. That last probe edit was approved at the prompt by mistake, then
  reverted; the file is unchanged.
- Not run: the lessons suite against the original demo's check (expected 12/17).
  That repo is not on this machine.

## Decisions

Kickoff step 0 (ADR 0002 as amended; facts in `docs/research/claude-code-precedence.md`):

- Every shell `ask` and `deny` rule has a PowerShell twin. Reason: a `Bash(...)` rule
  does not cover the PowerShell tool.
- The session-end command is `/repo-handoff`. Reason: a personal skill named
  `handoff` wins over a project command of the same name.
- A discarded climb uses `git reset --keep HEAD~1`. Reason: a user-level safety hook
  can pause every `git reset --hard`, which would stall an unattended climb.
- `ask` covers what runs the gate (`scripts/dev/**`, `package.json`, `.github/**`) and
  user-level instruction files. Reason: with a broad user-level edit allowance,
  nothing else would prompt. Remove the user-level rules after sprint 5.
- This repo's workflow wins over plugin workflows (CLAUDE.md, Workflow 8).
- The handoff note has no effort field. Reason: the repo does not steer anyone's
  effort setting.
- The baseline ran before the edits, one change from KICKOFF's order, so a red
  result could not be blamed on the edits.

Sprint 1 contract (`harness/sprint-01-contract.md`):

- No base branch found: fail closed. The sprint writes the ADR.
- The base branch is configurable (`baseBranch`, default `main`).
- `tests/kit-rules.test.mjs` covers AC-00.1 and AC-00.2 in this sprint.

For later sprints, decided by the maintainer:

- The sprint order stays as in spec 00. All sprints finish before the kit is handed over.
- Sprint 2 (R2.6): ship permission ask rules alongside the hook, and tell adopters to
  keep instruction folders in git. Reason: shell redirects are checked against edit
  rules, which a hook on the edit tools cannot see (precedence note, section 7).
- Sprint 2: Claude Code's own memory notes are a known limit, not a protected file
  (precedence note, section 11). It goes in `docs/LIMITATIONS.md`.
- Sprint 2: the kit's settings template covers both shell tools.
- Install or docs sprint: raise a "check your own setup" step for adopters in that
  sprint's contract. Not decided yet.

Still standing from the scaffold session: the kit lives in `kit/` (ADR 0001); the dev
guards (ADR 0002); no planner or generator subagents; commands stay in
`.claude/commands/`, the maintainer's convention.

## Artifacts

- `harness/sprint-01-contract.md` — the approved contract. Start here.
- `docs/research/claude-code-precedence.md`, `docs/research/github-actions-refs.md`.
- `kit/test/fixtures/seed-lessons-original.md` — fixture for AC-01.4.
- `docs/decisions/0002-dev-guards.md` — amended.

## Proposed lessons

- Give every shell permission rule a twin for each shell tool; a Bash rule does not cover the PowerShell tool. Source: docs/research/claude-code-precedence.md:101.
- Put the "what to do instead" hint where the agent will see it; when a deny rule and a hook guard the same path, only the rule's generic message shows. Source: docs/decisions/0002-dev-guards.md:52.
- Probe a guard only with an edit that is harmless if it lands; a probe edit to a real instruction file was approved by mistake. Source: HANDOFF.md:55.

## What's next

1. A fresh session runs `/sprint 01` from step 2 (the contract is approved): branch
   `feature/01-lesson-check`, build test-first, evaluator, fix, simplify, graduate.
2. Push any commit made after `2a13e13`, once the maintainer says yes.
3. Before the repo goes public: the first commit's HANDOFF.md used the maintainer's
   first name twice. This file no longer does, but history keeps it. Decide whether
   that matters.
4. Sprint 6: the workflow uses `actions/checkout@v5` and `actions/setup-node@v5`; the
   READMEs now show `@v7` (`docs/research/github-actions-refs.md`, section 6).
5. Sprints 2–7 in the order in `specs/00-product.md`. Later: package the kit as a
   Claude Code plugin; the paired-replay experiment (Hill C).
