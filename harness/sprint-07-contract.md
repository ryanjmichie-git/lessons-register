# Sprint 07 contract — Docs and release

Date: 2026-12-03. Spec: `specs/07-docs.md` (no edit). Branch: `feature/07-docs`, from
`main` at `a6c9a57`; it already holds the sprint 6 handoff, AC-06.3 and D6 commits.
Status: approved by the maintainer on 2026-12-03, as written. Asked first: R7.4 (no tool
named), R7.6 (deferred until this repo is public), and the bake-off source (read
grok-bakeoff-sweep and grok-bakeoff-arena read-only, through gh).

## Scope

Write the adopter docs: the root README (R7.1), the strategy guide (R7.2), and
LIMITATIONS in three parts (R7.3). Add a test that keeps the README's setup commands
working (AC-07.2) and the guide under 650 words (AC-07.3). No kit code changes.

## Design decisions

1. **D1 README outline (R7.1).** In order:
   1. What the kit is (two sentences).
   2. The three layers plus recovery ("git, or a local file-history tool").
   3. Set up a repository.
   4. Set up your user profile (today's three commands, kept).
   5. How propose → approve works.
   6. Limits (five bullets pointing to LIMITATIONS).
   7. Evidence: the link to cursor-agent-swarm. It is the original demo, and its check
      scores 12/17 on this repo's lessons suite (`evals/README.md`,
      `docs/hillclimb-log.md`); the kit scores 17/17.
   8. Manual checks (kept: AC-04.3, AC-05.5; one added, see D3).
   9. How this was built (`specs/`, `evals/`, `docs/hillclimb-log.md`).

   Windows paths and commands come first.
2. **D2 Repo setup (R7.1a).** A table "From the kit → To your repository", the same
   shape as `docs/github-setup.md` section 1:
   - the hooks to `.claude/hooks/`
   - the settings template
   - the register template
   - the propose-lesson skill
   - the CLAUDE.md import line

   Then one `verify` line for `package.json`, and the commands that confirm the setup:
   - `node .claude/hooks/check-lessons.mjs`
   - `node .claude/hooks/check-instructions.mjs`
   - `npm run verify`

   For a repo that already has `.claude/settings.json`: merge the template's
   `permissions.ask` and `hooks` into it. Layer 3 links to `docs/github-setup.md`.
   No new installer.
3. **D3 AC-07.2 test (`scripts/dev/readme.test.mjs`, dev-only).** It reads
   `README.md`.
   - **Repository:** make a temp git repo with a `package.json`, do each row of the copy
     table, run each command from the section's code blocks verbatim, and expect exit
     0. Then feed the copied guard a PreToolUse `Edit` on `CLAUDE.md` (the input shape
     of `hookInput` in `kit/test/guard-instructions.test.mjs`) and expect "ask". That
     proves the setup actually guards.
   - **User profile:** run `git clone` with this checkout's path in place of the URL.
     Set `HOME`, `USERPROFILE` and `CLAUDE_CONFIG_DIR` to temp folders. Run the dry
     run and assert its `Config folder:` line names the temp folder, and only then run
     `--apply`. That follows the hard rule against touching a real home folder.
   - Any setup command the test doesn't run must appear verbatim in "Manual checks".
     The only expected one is the GitHub clone URL: it fails for outsiders until the
     repo is public, so a new manual check covers it.
   - **AC-07.3:** `docs/GUARDING-INSTRUCTION-FILES.md` has under 650
     whitespace-separated words, the whole file counted.
   - **Links:** every relative link in `README.md` and `docs/*.md` resolves to a file.
     This supports AC-07.4.
4. **D4 Guide (R7.2).** About 550 words. It covers the problem, the three layers plus
   recovery, and a coverage table with these rows:
   - Claude Code local
   - Claude Code in the cloud
   - Cursor local
   - Cursor background agents
   - Codex
   - GitHub (the agents that run there: the Copilot coding agent and the Claude Code
     GitHub Action)

   Then "hook, permission rule or instruction?" and the honest gaps. Every tool claim
   links a note in `docs/research/` (`cloud-agents.md`, `cursor-codex-hooks.md`,
   `tool-loading.md`, `claude-code-hooks.md`, `claude-code-precedence.md`). ADR 0005
   may be linked as well, never instead. A claim with no note is cut, not guessed.
5. **D5 LIMITATIONS (R7.3).** Exactly three `##` parts: By design, Real constraints,
   Not yet verified. "What 'ask' does in each permission mode" becomes a `###` under
   Real constraints. Added under Not yet verified:
   - **Each setup ran once** in the bake-offs behind the seed lessons: one
     `run/<setup>-1` branch per setup in grok-bakeoff-arena (4 setups) and
     grok-bakeoff-sweep (3 setups), as of 2026-12-03. Source: their branch pages.
     Revised after the maintainer's testing on more repos.
   - **The register has no run data yet.**
   - **The paired replay (about 90 runs, estimated $290) is proposed and not run.**
     Source: `hillclimb/program.md`, "Hill C".

   The shell-write gap, the "ask" modes and the cloud agents that skip local hooks are
   already there; they stay, cross-checked. No other rewrite of existing entries,
   except where the docs-reviewer flags them.
6. **D6 R7.4.** "git, or a local file-history tool"; no tool named (maintainer,
   2026-12-03).
7. **D7 R7.5, names.** Prose names no person. The repo's own GitHub URLs (the clone
   URL, and the cursor-agent-swarm link that R7.1 requires) carry the account handle.
   They stay: R7.1 requires the link, and a repo page shows its owner anyway. Same
   reading as the existing lesson sources.
8. **D8 R7.6.** Deferred until this repo is public: a link from the public
   cursor-agent-swarm to a private repo would 404 (maintainer, 2026-12-03).
9. **D9 Evaluation.**
   - **docs-reviewer (fresh context):**
     - scope: `README.md`, `docs/GUARDING-INSTRUCTION-FILES.md`, `docs/LIMITATIONS.md`
       and the two docs the README sends a reader to (`github-setup.md`, `stop-gate.md`)
     - names across the whole tree and the commit messages
     - told to run `install-guard.mjs` only with `--home <temp>`
     - findings pasted verbatim into `harness/sprint-07-eval.md`
     - every Critical and Major fixed, at most two fix rounds
   - **evaluator (once, fresh):** the whole contract, holdout `--quiet`.
   - **No code-simplifier:** `kit/` is unchanged.

Spec readings (no spec edit):
- AC-07.1's "Docs honesty and Usability" means `evals/criteria.md` section 5 and the
  Usability block of `specs/success-criteria.md`.
- R7.2's "GitHub" row means the agents that run on GitHub, as in
  `docs/github-setup.md` section 5.
- "The original demo repo" is cursor-agent-swarm, as the README and
  `evals/README.md` already say.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Proof |
| --- | --- | --- |
| R7.1, AC-07.2 | README per D1, D2; every setup command run by the test or listed in Manual checks | `scripts/dev/readme.test.mjs`; docs-reviewer step 3 |
| R7.2, AC-07.3 | Guide per D4, under 650 words, answers hook vs permission rule vs instruction | `readme.test.mjs` word count; docs-reviewer step 5 |
| R7.3 | Three parts, with the six named items | docs-reviewer; evaluator |
| R7.4 | Recovery says "git, or a local file-history tool" | docs-reviewer |
| R7.5 | No private person or client named in files or commit messages | docs-reviewer step 2 (`git grep`, `git log`) |
| R7.6 | Deferred (D8) | recorded in HANDOFF.md |
| AC-07.1 | docs-reviewer PASS | `harness/sprint-07-eval.md` |
| AC-07.4 | Every tool claim links `docs/research/`; links resolve | docs-reviewer step 1; link check in the test |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-07-contract.md` | new | this contract |
| `README.md` | rewritten | R7.1 |
| `docs/GUARDING-INSTRUCTION-FILES.md` | new | R7.2 |
| `docs/LIMITATIONS.md` | changed | R7.3 |
| `scripts/dev/readme.test.mjs` | new | AC-07.2, AC-07.3, links |
| `harness/sprint-07-eval.md` | new | docs-reviewer and evaluator reports |
| `HANDOFF.md`, `NEXT_SESSION.md` | changed | close |

## Order of work

1. Commit the contract.
2. Write the test first (red: the README lacks the sections; the guide is missing).
3. README, guide, LIMITATIONS, one commit each.
4. `npm run verify` green.
5. docs-reviewer, then fixes.
6. Evaluator.
7. `/repo-handoff`.
8. Ask before the push and the pull request.

## Must pass at the end

- `npm run verify` green: 267 tests plus the new ones; guard/dev 68/68; lessons/dev
  17/17.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- docs-reviewer: PASS. Graduates into `evals/gate.json`: no.
- CI on the pull request: `verify (windows-latest)` and `verify (ubuntu-latest)` green
  (now required), and macOS green.

## Research needed first

None. Every tool claim reuses a note in `docs/research/`; a claim without one is cut.

## Out of scope

- Making the repo public, and any release tag: the maintainer's call, asked after docs-reviewer PASS.
- R7.6 (D8).
- A repo mode for the installer (spec 04 change).
- Running AC-04.3 and AC-05.5: the maintainer runs them.
- Filling `specs/success-criteria.md` counts (AC-00.4).
- Carried bugs (BUG-089 class, 092 to 107, the flaky Stop gate test).

## Risks and open questions

- **Plain-language sweep.** LIMITATIONS has 410 lines, written across six sprints. The
  docs-reviewer flags sentences over 25 words, which could produce many Minor
  findings. Criticals and Majors are fixed; Minors are fixed in the sections this
  sprint touches and listed otherwise.
- **The five-minute repo path is a copy table.** If the docs-reviewer's walk-through
  fails on it, the fix is a repo installer: a spec 04 change and its own sprint, not
  a patch here.
- **PowerShell is not run by the test.** The test runs the commands through the default
  shell: cmd on Windows, sh elsewhere. The README's claim covers PowerShell too; the
  commands are plain `node` and `git` calls, which shell quoting doesn't change.
- **The clone URL 404s for outsiders** while the repo is private, so it's a manual
  check until the repo goes public.

## Verification (end to end)

- `npm run verify` and `npm run evals` (pasted into the eval report).
- Red-first proof: the new test fails before the README rewrite.
- A mutation check:
  - drop a copy-table row → the guard-asks assertion fails
  - add a word past 650 → AC-07.3 fails
  - break a link → the link check fails
- The docs-reviewer's literal walk-through of both setup paths in temp folders.
- CI on all three OS after the approved push.
