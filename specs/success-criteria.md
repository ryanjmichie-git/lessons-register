# Success criteria (definition of done for v1)

Measured by `npm run verify`, `npm run evals`, the evaluator and docs-reviewer
subagents, and CI. The guard and lesson suites are deterministic, so one run is
exact; report the count for each line. There is no single done flag.

## Protection (the critical numbers)

- [ ] Guard dev: 65/65, critical 0 (AC-02.1). Holdout: 17/17 (AC-02.2).
- [ ] Lessons dev: 17/17, critical 0 (AC-01.1). Holdout: 7/7 (AC-01.2).
- [ ] Both suites in `evals/gate.json`, so every later turn keeps them at 100% (AC-01.6, AC-02.9).
- [ ] The invisible-Unicode check catches both planted characters (AC-06.2).

## Friction

- [ ] Guard dev: 0 friction cases (harmless edits are never blocked or asked about).
- [ ] Lessons dev: 0 friction cases (main after a lesson merge passes; feature work that does not touch the register passes).
- [ ] Guard CLI under 300 ms on Windows, git calls included (AC-02.8).

## Portability

- [ ] `npm run verify` green in CI on windows-latest and ubuntu-latest (AC-00.3).
- [ ] No dependencies (AC-00.2); `kit/` holds only adopter files (AC-00.1).

## Usability

- [ ] Repo setup and user-profile setup each fit in the README's 5-minute path (AC-04.2).
- [ ] Installer: dry run, apply, merge, idempotent, remove, malformed, spaces (AC-04.1).
- [ ] The manual checks in the README have been run once on a real Windows machine, by a person, and the date is recorded in HANDOFF.md (AC-04.3, AC-05.5).

## Honesty

- [ ] docs-reviewer PASS (AC-07.1). Every tool claim cites `docs/research/` (AC-07.4).
- [ ] ADRs exist for: no-base behavior (AC-01.5), bad hook input (AC-02.4), permission rules vs hook (AC-02.7), tools wired (AC-02.6), tool loading (AC-05.1).

## Optional

- [ ] Agentic evals: pass^3 on every task, within the approved budget (AC-08.2).
