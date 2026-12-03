# Sprint 06 contract — GitHub enforcement (layer 3)

Date: 2026-12-03. Spec: `specs/06-github-enforcement.md` (no edit). Branch:
`feature/06-github-enforcement`, from `main` at `10b63ab` (CI green, run 47043345905).
Status: approved by the maintainer on 2026-12-03, as written, with the recommended
option for D1 to D6 (D4: the maintainer makes the throwaway commit; D6: asked again
before the repo setting changes).

## Scope

Layers 1 and 2 run only where the agent runs, and cloud agents may skip project hooks
(`docs/research/cloud-agents.md`). This sprint ships the layer that runs on every pull
request: a CI workflow template, a CODEOWNERS template, a check that fails on hidden
or bidirectional Unicode in protected instruction files, and the setup doc with the
branch-protection command and a table of which layer covers which agent.

## Design decisions

1. **D1 Verify command in CI.** The template runs `npm run verify`, with a comment to
   change it if `.lessons-register.json` sets another `verify`. Reading the JSON in
   YAML would need a script.
2. **D2 Matrix and actions.** `windows-latest`, `ubuntu-latest` and `macos-latest`;
   macOS stays if its job finishes no slower than the Windows job (about 3 minutes
   today). It is free on public repos and runs the case-insensitive-disk tests ubuntu
   skips. Actions at v7 if the research follow-up shows its fork rule hits only
   `pull_request_target`, else v6.
3. **D3 `check-instructions.mjs`.** Files: `git ls-files --cached --others
   --exclude-standard -z` at the repo top, kept when the guard's `decide()` does not
   allow a `Write` on a branch named `main` with the repo's `.lessons-register.json`.
   Outside git: exit 1, "not a git repository". Characters: U+202A–202E, U+2066–2069,
   U+200E, U+200F, U+061C (UAX #9); U+200B, U+200C, U+200D, U+2060; U+FEFF except as
   the first character; U+E0000–E007F. Output: `path:line:col: U+XXXX <NAME> (...)`,
   one line each, exit 1. It imports `./guard-instructions.mjs`.
4. **D4 AC-06.3.** The guard denies an agent's edit to the register off `lesson/*`, so
   the maintainer makes the throwaway commit by hand. Claude pushes it (asking first),
   opens a draft pull request, records the failing run and closes it.
5. **D5 Evaluation.** `red-teamer` on `check-instructions` (40k), then `evaluator`
   (60k), then `code-simplifier` (25k).
6. **D6 This repo's branch protection.** After the merge, with the maintainer's OK,
   Claude runs the doc's `gh api` command on this repo's `main` once, so the command
   is tested.

Spec readings (no spec edit): R6.2's `.claude/**` is root-anchored in CODEOWNERS, so
the template uses unanchored `.claude/`, as the guard protects `.claude/` at any depth;
copies are set per adopter, so the template has a commented line for them; R6.3's
doc says both that an author cannot approve their own pull request and that admins
bypass branch protection by default; R6.5's table adds claude-code-action and the
Copilot coding agent.

### Amended 2026-12-03, after the red-team (`evals/proposed/2026-12-03-ci.md`)

Approved by the maintainer:

- **D1 (F1, Major).** A pull request could drop `check-instructions` from
  `package.json`'s `verify` and plant a character in the same change. The workflow
  now runs `check-lessons` and `check-instructions` as their own steps, from the
  protected workflow, then `npm run verify`. The scripts' folder is one `KIT:` line
  (`.claude/hooks` in the template, `kit/bin` here); R6.6 compares the rest byte for byte.
- **D3 (F2, Major).** The fixed list missed 14 invisible characters. The check flags
  every code point with Unicode's `Default_Ignorable_Code_Point` property (it holds
  all 21 listed before), except inside a whole emoji sequence (`RGI_Emoji`), and a BOM
  as the first character. Names are printed for the 17 common ones.
- **F4 (Major) and F7 (Nit).** A tracked symlink to a folder is followed, and each
  file under it is judged at its path through the link. A lone CR ends a line.
- F3, F5, F6 (binary files), F8 and the fork question go to LIMITATIONS.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R6.1, AC-06.1 | The workflow template has the triggers, `fail-fast: false`, the matrix, Node `'24'`, `fetch-depth: 0`, the verify step and the chosen action majors | `kit/test/templates.test.mjs`, plain-text checks |
| R6.6 | `.github/workflows/verify.yml` is the template, byte for byte | `tests/dev-hooks.test.mjs` |
| R6.2 | CODEOWNERS has a line covering every name, folder and file the guard exports (minus `.git`), the register, `.lessons-register.json`, the workflow folder and CODEOWNERS | `kit/test/templates.test.mjs`, built from `NAMES`, `FOLDERS`, `FILES` |
| R6.4, AC-06.2 | U+202E in `CLAUDE.md` and U+200B in a `SKILL.md` fail with the file and line; clean files, and the same characters in `src/a.ts`, pass | `kit/test/check-instructions.test.mjs` |
| R6.4 | The check runs in this repo's verify, and this repo is clean | `npm run verify` output |
| R6.3, R6.5 | `docs/github-setup.md`: setup steps, the exact `gh api` call, the solo-maintainer note, the agents-by-layers table citing `docs/research/` | evaluator; D6 |
| AC-06.3 | After an approved push: CI green on every OS; a throwaway pull request that edits the register off `lesson/*` fails CI and is closed | run links in `harness/sprint-06-eval.md` |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-06-contract.md` | new | this contract |
| `kit/bin/check-instructions.mjs` | new | R6.4 |
| `kit/test/check-instructions.test.mjs` | new | AC-06.2 |
| `kit/templates/github/workflows/verify.yml` | new | R6.1 |
| `kit/templates/github/CODEOWNERS` | new | R6.2 |
| `kit/test/templates.test.mjs` | changed | AC-06.1, R6.2 |
| `.github/workflows/verify.yml` | changed | R6.6 |
| `tests/dev-hooks.test.mjs` | changed | R6.6 |
| `package.json` | changed | verify runs the check |
| `docs/github-setup.md` | new | R6.3, R6.5 |
| `docs/LIMITATIONS.md` | changed | CODEOWNERS case, the check's limits, cloud agents |
| `docs/research/github-codeowners-protection.md` | changed | research follow-up |
| `harness/sprint-06-eval.md` | new | evaluator report |

## Must pass at the end

- `npm run verify` green: the 239 tests plus the new ones, lessons/dev 17/17,
  guard/dev 68/68, `check-instructions` clean on this repo.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- Graduates into `evals/gate.json`: no.
- CI green on every OS in the matrix; the AC-06.3 run fails on the lesson check.
- Mutation checks: dropping U+202E from the list, dropping the `decide()` filter, or
  dropping one CODEOWNERS line each fails a test.

## Research needed first

Done: `docs/research/cloud-agents.md`, `docs/research/github-codeowners-protection.md`.
Follow-up before code: which events `actions/checkout@v7`'s fork rule covers, the
runtime each v7 action declares, and the Unicode names of the listed code points.

## Out of scope

- Spec 07 docs (README rewrite, `docs/GUARDING-INSTRUCTION-FILES.md`).
- A CODEOWNERS file for this repo: it would name the maintainer's account in a public file.
- BUG-089's device-path rule, the flaky Stop gate test, BUG-092 to 103, AC-04.3.

## Risks and open questions

- **Friction.** U+200D in emoji sequences and U+200C in Persian or Indic text fail
  the check; the message names the character.
- **Not caught.** Files that are not UTF-8, homoglyphs, invisible characters outside
  the list; `Claude.md` has no code owner (CODEOWNERS is case sensitive) while the
  guard catches it locally. All go to LIMITATIONS.
- **Untested docs.** The `gh api` body is built from the REST docs; only D6 runs it.
  Whether `contexts` may be `[]` beside `checks` is not documented.
- **Check names.** The docs do not say how a matrix job's check is named; this repo's
  CI shows `verify (windows-latest)`.
