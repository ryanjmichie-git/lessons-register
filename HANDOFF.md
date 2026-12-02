# Handoff

Date: 2026-12-02. Sprint 03 merged (pull request #3, `3de1e88`, CI green on both
systems; the Stop gate's POSIX branch ran for the first time on ubuntu). Sprint 04,
spec 05 (tool loading and the propose-lesson skill): research, contract, build, four
evaluator rounds (FAIL, FAIL, FAIL, PASS at round 4, scoped), code-simplifier.
Claude Code 2.1.292 on Windows 11, Node 24.14.1, git 2.53.0.windows.1. Branch
`feature/04-tool-loading`, 16 commits on `main` (`3de1e88`), plus the handoff commit. Not pushed; no pull
request yet.

## Built

- `cae60a8` docs: contract approved (9 design decisions); `docs/research/tool-loading.md` and `cursor-grok-build.md` (docs-researcher).
- `2e01bb5` docs: spec 00 (the Grok Build desktop app is Cursor) and spec 05 R5.4 ("or a skill folder").
- `314150c` feat: R5.2: the lesson check fails when a copy or the AGENTS.md block drifts; exports for sync.
- `2f54f58` feat: R5.2: `kit/bin/sync-lessons.mjs`; nothing it writes leads outside the repo.
- `9e63410` feat: R5.5: templates for the register, the CLAUDE.md import, the AGENTS.md block.
- `5bea4c9` feat: R5.3, R5.4: the propose-lesson skill template.
- `d1198a9` docs: ADR 0007 (AC-05.1), LIMITATIONS, README "Manual checks" (AC-05.5), kit/README; guard cases proposed.
- `d70c0b7` eval round 1 FAIL (BUG-074 to 079); `c2bb81e` fix BUG-074 to 076; `fcca301` this repo runs the skill (BUG-077).
- `bdf7c59` eval round 2 FAIL (BUG-080 to 083); `7835455` fix: sync runs the spelling check first; three sentences.
- `1e6d99c` eval round 3 FAIL (BUG-084, 085); `eb8763b` docs: BUG-084 sentences narrowed.
- `1e894fe` eval round 4 PASS (scoped).
- `13b3633` refactor (code-simplifier): one redundant condition in sync's notice.

Commit messages that are wrong (history not rewritten):

- `7835455`: says sync writes nothing while any name is not the file's own. It checks only names whose file exists; a new copy is written once under its configured name (BUG-084, narrowed in `eb8763b`).
- `d1198a9`: says each sentence about the drift check was read against the code. ADR 0007 still claimed a missing block cannot cut Codex off; a root `AGENTS.override.md` did (BUG-074).

## Test status

```
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 210
ℹ pass 210
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45
verify exit=0

> node evals/run.mjs
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=0
```

Holdout, run by the main session with `--quiet`, at `13b3633`:

```
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Round 4 (scoped, `harness/sprint-04-eval.md`): PASS, Protection 10, Correctness 8,
Friction 8, Portability 8 (CI not run), Honesty 9, Simplicity 9.

Live: after `fcca301`, this session's skill list showed `propose-lesson` with its
description (Claude Code parsed the frontmatter). The full AC-05.5 check is not run.

Subagent tokens: research 116k (docs-researcher 26.9k and 48.2k, two spot-checks
20.0k and 21.0k); evaluator rounds 78.9k (budget 65k), 82.8k (60k), 56.9k (50k),
25.1k (15k); code-simplifier 21.9k (30k).

CI: not run on this branch.

## Decisions

- Cursor's desktop app was renamed Grok Build on 30 Nov 2026; docs.grok.com/build counts as Cursor's docs (maintainer; `docs/research/cursor-grok-build.md`). The Grok Build terminal app stays a non-goal (spec 00).
- The contract's 9 design decisions stand (`harness/sprint-04-contract.md`; [ADR 0007](docs/decisions/0007-tool-loading.md)): Claude Code imports the register; Cursor and Codex read one block in the root AGENTS.md, since neither can include a file; the skill lives in `.claude/skills/`, which Cursor also loads.
- The register template is added in this sprint, and this repo runs the skill (maintainer).
- BUG-074 closed in code: a root `AGENTS.override.md`, which Codex reads in place of AGENTS.md, carries the block too (maintainer).
- BUG-080 closed as a class: sync runs the check's spelling rule before writing (maintainer). BUG-084, its third bug, was fixed by narrowing the claims, not the code, since the check catches it right after one write (maintainer).
- Behavior bugs fixed before the PR; BUG-078, 079, 085 (nits) ship as known issues (maintainer).
- Fix round 3 went past `/sprint`'s limit of two (maintainer); rounds 2 to 4 were scoped.
- Two sprint 01 tests now assert the drift problem as well as the branch problem (R5.2 makes an edited copy a second problem); both assert more than before (`314150c`).

## Artifacts

- `kit/bin/check-lessons.mjs` (drift check, `syncPlan`, `misspelled`), `kit/bin/sync-lessons.mjs`.
- `kit/templates/lessons/` (`team-lessons.md`, `claude-md-import.md`, `agents-md-section.md`); `kit/templates/claude/skills/propose-lesson/SKILL.md`.
- `kit/test/sync-lessons.test.mjs`, `templates.test.mjs`, `propose-lesson-skill.test.mjs`; new tests in `kit/test/check-lessons.test.mjs`.
- `.claude/skills/propose-lesson/SKILL.md` (this repo's copy; `tests/dev-hooks.test.mjs` keeps it byte-equal).
- `docs/decisions/0007-tool-loading.md`; `docs/LIMITATIONS.md` ("Loading the lessons" in each part); `kit/README.md`; `README.md` ("Manual checks").
- `docs/research/tool-loading.md`, `cursor-grok-build.md`, `README.md`.
- `harness/sprint-04-contract.md`, `harness/sprint-04-eval.md` (rounds 1 to 4).
- `evals/proposed/2026-12-02-sprint-04.*` (P-sprint-04-01 to 05: the guard's skill-folder gap, 4 critical misses); `evals/proposed/2026-12-02-evaluator-sprint-04.*` (P-eval-04-01, 02: the override; the check now catches both).

## Proposed lessons

- Write a doc sentence or a comment only for what the code does; read each claim against the code and its inputs before committing. It recurs: BUG-069 (sprint 03), BUG-074, 081, 084 (sprint 04); a recurring lesson becomes a check. Source: BUG-084 in `harness/sprint-04-eval.md` (round 3).
- Before writing that a check stops a tool losing a file, list every file the tool reads in its place from the research note. Source: BUG-074 in `git show d70c0b7:harness/sprint-04-eval.md`.
- Put each contract deliverable's timing in the contract file, not only in the plan. Source: BUG-077 in `git show d70c0b7:harness/sprint-04-eval.md`.
- Set an evaluator budget from the last round's actual cost; all four sprint 04 rounds overran theirs. Source: commit messages of `d70c0b7`, `bdf7c59`, `1e6d99c`.
- Carried over, not yet promoted: never read a failed git call as "no" (BUG-044); pin git with `GIT_DIR`, not `GIT_CEILING_DIRECTORIES` (BUG-038); write scripts with a backslash to a file (it recurred: `evals/proposed/2026-12-02-sprint-04.jsonl` lost its backslashes through a heredoc and was rewritten); set `NoDefaultCurrentDirectoryInExePath` in the process (`5ce7bc3`); check the tool version before dogfooding a field (`a14a74e`); run the old code before writing what a bug did (BUG-024); name the exact cases in a commit message (BUG-027); no `realpathSync` vs `.native` on Windows (`1fb454c`); do not select holdout lines in the editor; green suites are not proof a guard holds; revert each fix once and watch its test fail (`e9c7c70`); after the second bug of one class, recommend the rule that closes it (`40f765c`).

## What's next

1. Push `feature/04-tool-loading` and open its pull request (ask first). CI must pass on windows-latest and ubuntu-latest (AC-00.3). Known issues for the PR: BUG-078, 079, 085; the two wrong commit messages above.
2. The guard does not ask on `.agents/skills/`, `.cursor/skills/`, `.codex/skills/` (P-sprint-04-01 to 05). Fixing it is a spec 02 edit and changes AC-02.1's count; the maintainer decides when.
3. Sprint 5: spec 04, the user-level install (`kit/bin/install-guard.mjs`); contract `harness/sprint-05-contract.md` in plan mode. R4.7 (Cursor user-level hooks) now reads docs.grok.com.
4. Manual checks by a person: AC-05.5 (README); the "repo is red" `systemMessage`; the sprint 02 checks (a hook "ask" in each mode, `Edit(/**/CLAUDE.md)` on a root CLAUDE.md); Cursor loading the AGENTS.md block and `.claude/skills/` (`docs/LIMITATIONS.md`, "Not yet verified").
5. Upgrade Claude Code to v2.1.295 or later, then add `"onFailure": "block"` to this repo's guard entry.
6. Promote proposed cases (sprint 02, 03, 04, evaluator files in `evals/proposed/`); promoting into a suite changes its AC count (spec edit).
7. `docs/research/`: "when edited hooks take effect" is still planned.
8. Housekeeping: `%TEMP%\stop verify 68Rfuq` and `stop verify vqISMr`; scratch scripts in the session scratchpad; carried items (P-evaluator-10, the `%TEMP%\lessons-eval-*` leak, the first name in the first commit, `actions/checkout@v7` and `setup-node@v7` in sprint 6).
