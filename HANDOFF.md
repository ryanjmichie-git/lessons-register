# Handoff

Date: 2026-12-07. Sprint 07 is merged (pull request #10, merge `016fdcd`) and the
repository is public. Branch `feature/07b-going-public`, from `main` at `016fdcd`,
records the going-public decisions and the two manual checks. Claude Code 2.1.334
(`claude --version`), Windows 11, Node v24.14.1.

## Built

- `016fdcd` pull request #10 merged by Claude at the maintainer's request. The last CI run on it, 47179665666 at `b3261b0`, passed on windows-latest, ubuntu-latest and macos-latest. `harness/sprint-07-eval.md` records run 47178270185 at `9896d32`; `b3261b0` only added that record. The branch stays on origin, like the earlier ones.
- The repository went public on 2026-12-07 (maintainer's OK). `main` still requires `verify (windows-latest)` and `verify (ubuntu-latest)`.
- R7.6: cursor-agent-swarm pull request #6, one README line pointing here, on `docs/lessons-register-pointer` (`95d08e3`). Merged as `a9bab86` by Claude at the maintainer's request.
- Pull request #11, `lesson/mutation-claims-only-for-run-mutants` (`db733d7`): the first proposed lesson, made by the propose-lesson skill during AC-05.5. CI run 47766485105 passed on all three. Merged as `edd890a` by Claude at the maintainer's request; the register on `main` now holds 3 lessons.
- This branch: the README's clone check drops "While this repository is private ..."; this handoff.

## Manual checks

| Check | Date | Run by | Result |
| --- | --- | --- | --- |
| AC-04.3 the user-level install | 2026-12-07 | the maintainer, Windows 11, Claude Code 2.1.334 | Pass. `--apply` installed the guard in the home folder; in an empty folder outside git, a Write to CLAUDE.md prompted with the guard's reason; after No, `Test-Path .\CLAUDE.md` printed `False`. |
| AC-05.5 the propose-lesson skill | 2026-12-07 | the maintainer, same machine | Pass. It showed the line and waited; branched `lesson/mutation-claims-only-for-run-mutants` from `main` at `016fdcd`; added one line; ran verify; committed `db733d7`; asked before the push; switched back to `main`. |
| The clone from GitHub | 2026-12-07 | Claude, on the maintainer's machine with the credential helper off | Clone exit 0, at `016fdcd`. Not a machine with no GitHub sign-in, which the README asks for. |

## Test status

```
> lessons-register@0.0.0 verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node kit/bin/check-instructions.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
check-instructions: ok (17 instruction files)
ℹ tests 271
ℹ pass 271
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

## Decisions

- **Commit email (maintainer):** history stays as it is.
  - 214 of the 215 commits before the merge carry the maintainer's personal email address as author.
  - Removing it would need a history rewrite. Every cited hash would change, and GitHub keeps the old commits behind closed pull requests anyway.
  - From now on: GitHub's "Keep my email addresses private" is on, so web merges use the noreply address. This repository's local git config uses the noreply address too; `016fdcd` and `db733d7` already do.
  - Left as they were: the global git config, and GitHub's "Block command line pushes that expose my email". Other repositories still commit with the personal address.
- **Handle and full name:** kept.
  - The handle is in every repository URL.
  - Correction to the 2026-12-03 handoff (`016fdcd:HANDOFF.md:68`): the full name is on the first commit, `c109c48`, with the noreply address. It is not on a web merge.
  - An old HANDOFF.md (`92dbc9d`) names the maintainer by first name. It is not in the current tree.
- **Going public (maintainer):**
  - A scan of all 217 commits before the change found no tokens or keys, and no personal email address or surname in any file.
  - The holdout cases are public now. Nothing in `specs/` or `docs/decisions/` covers that. The main session's rule against reading them is unchanged, but anyone else can read them.
- **R7.6 (maintainer):** Claude made the change in cursor-agent-swarm, which has no CI, and merged it at the maintainer's request.

## Artifacts

- `README.md` (the clone check), `HANDOFF.md`, `NEXT_SESSION.md`.
- https://github.com/ryanjmichie-git/lessons-register/pull/11 and https://github.com/ryanjmichie-git/cursor-agent-swarm/pull/6.

## Proposed lessons

- Before a repository goes public, check commit author names and emails, not only file contents. Source: `016fdcd:HANDOFF.md:68`, which listed the handle and the full name but not the personal email on 214 commits.
- When a test runs commands from a doc, give every command a temp home, not just the installer. Source: `harness/sprint-07-eval.md`, BUG-114.
- Promoted: "Claim a mutation result only for the mutants the script ran", merged in pull request #11 (`edd890a`).
- Carried, not yet promoted: the three in `git show f4da69e:HANDOFF.md` and every item it carries.

## What's next

1. Merge this branch's pull request (the maintainer's call).
2. `specs/success-criteria.md`: tick the manual-checks line, now that the dates are recorded above. Specs change only with the maintainer's approval. The counts (AC-00.4) are still open too.
3. The maintainer's testing on more repositories, then revise LIMITATIONS "Each setup ran once" and the README's Evidence section.
4. The installer's dry run prints a `Backup:` path that it does not write (`kit/bin/install-guard.mjs:99`, `:151`). It's a wording fix under spec 04.
5. The user-level guard stays installed on the maintainer's machine until they run `install-guard.mjs --remove`.
6. Not fixed (listed in `harness/sprint-07-eval.md`, round 1):
   - long sentences in older text (LIMITATIONS, `docs/github-setup.md`, `docs/stop-gate.md`);
   - the test does not parse `~~~` fences;
   - Manual checks are matched by substring.
7. Spec 08 (optional, paid; ask first).
8. Carried:
   - the BUG-089 class;
   - the guard's symlink gap;
   - BUG-092, 093, 094, 101, 102, 103, 105, 106, 107;
   - the flaky Stop gate test (`kit/test/stop-verify.test.mjs:296`);
   - promoting proposed cases.

The temp folders from sprint 7 are deleted (the maintainer, 2026-12-04 to 07).
