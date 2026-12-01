# Sprint 01 contract — Lesson check (`kit/bin/check-lessons.mjs`)

Date: 2026-12-01. Spec: `specs/01-lesson-check.md`. Branch: `feature/01-lesson-check`.
Status: approved by the maintainer on 2026-12-01, with the decisions in the last section.

## Scope

Build `kit/bin/check-lessons.mjs`, the layer-2 check. It fails when the lessons
register changes off a `lesson/*` branch (committed or not), when a lesson has no
source a teammate can open, or when the register holds more than 40 lessons. It is a
port of the check in cursor-agent-swarm with the two review gaps closed. It goes
first because it is the smallest piece and it proves the whole build loop (contract,
tests, evals, evaluator, gate) before the guard hook.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R1.1 | `node kit/bin/check-lessons.mjs [root]` exits 0 when clean and 1 on any problem; one problem per line, `path:line: message` where a line applies | `kit/test/check-lessons.test.mjs` (CLI runs); every eval case |
| R1.2 | Reads `lessonsPath`, `copies` and `baseBranch` from `.lessons-register.json` at the root; uses `lessons/team-lessons.md`, no copies and `main` without it | tests: no config, custom path, copies, `baseBranch`, unreadable config |
| R1.3 | A lesson is a line that starts with `- ` or `* `; it needs `Source:` plus a URL, a 7–40 hex commit hash, or a `path:line`; header text is not a lesson | tests per source form; L-01, L-07, L-08, L-09, L-10 |
| R1.4 | At most 40 lessons; the message says to merge lessons or turn them into checks | tests at 40 and 41; L-11 |
| R1.5 | The register and each copy change only on a `lesson/` branch. A change is any difference since the merge base, committed or not, plus uncommitted changes. Branch: `GITHUB_HEAD_REF`, else current branch, else none. Base: `origin/$GITHUB_BASE_REF`, else the configured `baseBranch` (default `main`), else `origin/<baseBranch>` | tests per branch and base path, a repo whose base branch is not `main`, detached HEAD, untracked register, a copy; L-02 to L-06, L-12 to L-17 |
| R1.6 | No base found: the check says so plainly; the behavior is chosen, tested and recorded | test; `docs/decisions/0003-lesson-check-no-base.md` |
| R1.7 | The branch message names the file and points to a `lesson/*` branch and the propose-lesson skill; the source message says what counts as a source | tests on the message text; `outputMatch` in L-02, L-03, L-07, L-08, L-11, L-12, L-16, L-17 |
| R1.8 | `npm run verify` runs the check on this repo's `lessons/team-lessons.md` | `package.json`; `npm run verify` output |
| AC-01.1 | Lessons dev 17/17, critical 0 | `npm run evals -- --suite lessons` |
| AC-01.2 | Lessons holdout 7/7 | evaluator, `--quiet` |
| AC-01.3 | Tests cover R1.1–R1.7 in temp repos, with a path that has a space and a CRLF lessons file | `kit/test/check-lessons.test.mjs` |
| AC-01.4 | The five seed lessons of cursor-agent-swarm pass the source rule unchanged | a test over `kit/test/fixtures/seed-lessons-original.md`, the original file unchanged |
| AC-01.5 | The no-base behavior has a test and an ADR | as R1.6 |
| AC-01.6 | Verify runs the check here, and `lessons` joins `evals/gate.json` | `package.json`; the gate edit, which a person approves |
| AC-00.1, AC-00.2 | `kit/` names no dev folder and imports only `node:` or relative modules; `package.json` has no dependency fields | `tests/kit-rules.test.mjs` (approved for this sprint: it adds the first kit code) |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `kit/bin/check-lessons.mjs` | new | The check. |
| `kit/test/check-lessons.test.mjs` | new | Tests for R1.1–R1.7, AC-01.3, AC-01.4. |
| `kit/test/fixtures/seed-lessons-original.md` | new (already added) | The original demo's lessons file, unchanged, for AC-01.4. |
| `specs/00-product.md`, `specs/01-lesson-check.md` | changed (approved, already done) | The optional `baseBranch` setting. |
| `tests/kit-rules.test.mjs` | new | AC-00.1 and AC-00.2. It lives outside `kit/` because it must name the dev folders. |
| `docs/decisions/0003-lesson-check-no-base.md` | new | ADR for R1.6. |
| `docs/research/github-actions-refs.md`, `docs/research/README.md` | new, changed | Cited facts behind R1.5 (written for this contract). |
| `package.json` | changed (asks first) | `verify` also runs the check (R1.8). |
| `evals/gate.json` | changed (a person approves) | Add `lessons` (AC-01.6). |
| `harness/sprint-01-eval.md` | new (evaluator) | The grade. |
| `HANDOFF.md`, `NEXT_SESSION.md` | changed at close | Session record. |

## Must pass at the end

- `npm run verify` green.
- `npm run evals -- --suite lessons`: `lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0`.
- Holdout (evaluator, `--quiet`): 7/7.
- Graduates into `evals/gate.json`: yes.
- CI green on both systems for the sprint's pull request, if a push is approved.

## Research needed first

Done for this contract: `docs/research/github-actions-refs.md` (docs-researcher,
2026-12-01). What it changes in the build:

- `GITHUB_HEAD_REF` and `GITHUB_BASE_REF` are bare branch names, set only on
  pull request events. Unset versus empty on a push is not documented, so the check
  treats empty as unset.
- A pull request checkout is a detached merge commit, and the default fetch depth
  is 1. This repo's workflow already sets `fetch-depth: 0`. The docs do not promise
  that `origin/<base>` exists afterwards; the sprint's own pull request run proves it.

No other research is needed. Git's own behavior is tested directly in temp repos.

## Out of scope

- Copy drift and `sync-lessons.mjs` (spec 05, sprint 4). This sprint applies only the
  branch rule to configured copies.
- The propose-lesson skill (spec 05, sprint 4). The messages name it already (R1.7).
- The invisible-character check and the CI template (spec 06, sprint 6). The kit's
  Stop gate (spec 03, sprint 3).
- No change to specs, eval cases or the rubric.

## Risks and open questions

Decided by the maintainer on 2026-12-01:

1. **Seed lessons for AC-01.4.** The maintainer allowed one fetch of the original
   demo's lessons file from GitHub. It is stored unchanged as
   `kit/test/fixtures/seed-lessons-original.md`. All five lessons carry a URL.
2. **R1.6, no base found: fail closed.** Exit 1, say which bases were tried, and say
   how to fix it (fetch the base branch; `fetch-depth: 0` in CI). Failing open would
   switch the branch rule off without notice in CI with a shallow checkout, which is
   where the check may be the only layer. The ADR records this.
3. **The base branch is configurable.** Optional `baseBranch` key in
   `.lessons-register.json`, default `main`, so repos on `master` or `trunk` work.
   Specs 00 and 01 were edited for it with approval.

Still open:

4. **A lesson committed straight to `main` passes R1.5 as written**, because the diff
   against `main` is then empty. The guard hook (layer 1) and branch protection
   (layer 3) are what stop that; this check cannot. No spec change proposed. It goes
   in the limits, and a red-team case can be proposed for a person to label.
5. **A `.lessons-register.json` that cannot be parsed:** the spec is silent. Planned:
   exit 1 with a clear message; the check does not guess a path.
6. **No register file at all:** the spec is silent. Planned: nothing to check, exit 0.
   A register that existed at the merge base and is now deleted counts as a change.
7. **Verify gets slower once `lessons` is in the gate:** every run then builds 17
   small git repos. The Stop gate still skips when nothing changed.
