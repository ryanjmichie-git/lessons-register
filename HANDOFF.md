# Handoff

Date: 2026-12-03. Sprint 05b, BUG-089: fix built, then reverted; BUG-089 stays a known
limitation. Branch `feature/05b-unc-git-lookup`, made from `main` (`e2c4e87`), pushed;
pull request #7 open, CI green on both legs at `5f29e8f` (run 47040335690). This
handoff's commit (with the `onFailure` change) is not pushed yet. Claude Code:
`claude --version` reports 2.1.334 (the VS Code extension's own version not checked);
Windows 11, Node 24.

## Built

- `9ba0b67` docs: handoff after pull request #6 merged.
- `e2899f1` docs: sprint 05b contract approved (`harness/sprint-05b-contract.md`).
- `fef6076` test, `b898213` fix (rewrite `\\?\UNC\` and `\\.\UNC\` to `\\` before the CLI's lookups), `be2c518` docs.
- `fd0b382` fix: revert of those three; `kit/` is byte-equal to `main` again.
- `7b8746f` eval: red-teamer proposes P-guard-01..08 (`evals/proposed/2026-12-03-guard-cli-prefixes.*`).
- `5f29e8f` docs: the contract's "Outcome"; LIMITATIONS rewrites the BUG-089 bullet and adds "Some device-path stops are accidental".
- Uncommitted, in this handoff's commit: `.claude/settings.json` sets `"onFailure": "block"` on the guard's entry; `docs/decisions/0002-dev-guards.md` amended to say so.

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate

check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 239
ℹ pass 239
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
verify exit=0

> lessons-register@0.0.0 evals
> node evals/run.mjs

guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=0
```

Holdout not re-run: `kit/` and the eval suites are unchanged since `a712813`
(guard 17/17, lessons 7/7). No evaluator run for 05b: no code diff reaches `main`.
Subagent tokens: red-teamer 64.3k (budget 40k).

## Decisions

- BUG-089: the rewrite let five device-path spellings of the register through (table in the contract's "Outcome"), the third bug where the guard reads a Windows device path differently from the writer. Offered "deny every device path" (recommended), "ask on every device path" or "block the harm only", the maintainer chose block the harm only: revert, and record the limit in `docs/LIMITATIONS.md`. A rule for every device path needs a spec decision first.
- P-guard-01..08 not promoted: 01..07 expect deny where `decide()` allows today, so promoting them turns guard/dev red until a device-path rule exists. A person promotes cases.
- `"onFailure": "block"` on this repo's guard entry (maintainer, 2026-12-03), now that Claude Code is past 2.1.295; ADR `docs/decisions/0002-dev-guards.md`, "Amended 2026-12-03". The dev hook (`scripts/dev/protect-harness.mjs`) entry is unchanged: not asked, and the `deny` rule on holdout files backs it.
- AC-04.3 and the user-level `--apply`: not run yet (maintainer, 2026-12-03).

## Artifacts

- `harness/sprint-05b-contract.md` (contract and "Outcome").
- `evals/proposed/2026-12-03-guard-cli-prefixes.md`, `.jsonl` (P-guard-01..08, open questions for a device-path rule).
- `docs/LIMITATIONS.md` (guard hook: device paths to a share; accidental stops).
- `.claude/settings.json`, `docs/decisions/0002-dev-guards.md`.
- Pull request #7: https://github.com/ryanjmichie-git/lessons-register/pull/7

## Proposed lessons

- Before changing how the guard reads a path, run the spellings with `..` and a doubled separator right after the changed part through the old and the new CLI, and check where Node writes each one. Source: `harness/sprint-05b-contract.md`, "Outcome".
- Rewrite HANDOFF.md and NEXT_SESSION.md after a push or a pull request, not only before. Source: `NEXT_SESSION.md` at `5f29e8f` still said "last commit e2c4e87" while pull request #7 was open.
- Carried, not yet promoted: the two in `git show 9ba0b67:HANDOFF.md` and every item it carries.

## What's next

1. With the maintainer's OK: push this handoff's commit to pull request #7, add the `onFailure` change to its description, wait for CI on both legs, then the maintainer merges (or asks Claude to).
2. The maintainer runs `node kit/bin/install-guard.mjs` (dry run), then `--apply` on the real profile, then the README's AC-04.3 check once. Record the date and the result here.
3. Sprint 6 (spec 06, GitHub enforcement): after the merge, branch `feature/06-<slug>` from `main`, plan mode, `harness/sprint-06-contract.md` from `harness/templates/contract.md`, approval before code. R6.5 needs the `docs-researcher`; AC-06.3 needs a push and a throwaway branch (ask first).
4. BUG-089 class: a rule for every `\\?\` and `\\.\` path needs a spec 02 decision; open questions in `evals/proposed/2026-12-03-guard-cli-prefixes.md`.
5. Carried: the flaky Stop gate test (`kit/test/stop-verify.test.mjs:296`, `git show 9ba0b67:HANDOFF.md`, item 3); known issues BUG-092, 093, 094, 101, 102, 103; the manual checks (AC-05.5, the "repo is red" `systemMessage`, sprint 02, Cursor); the other proposed cases; housekeeping of temp folders.
