# Handoff

Date: 2026-12-02. Sprint 02, the guard hook: contract, build, seven evaluator rounds
(PASS at round 6, scoped round 7 PASS), code-simplifier, AC-02.9 dogfood. Claude Code
2.1.292 on Windows 11, Node 24.14.1, git 2.53.0.windows.1. Branch
`feature/02-guard-hook`, 21 commits on `main` (`c87aff8`, pull request #1 merged).
Not pushed; no pull request yet. The repo on GitHub is private.

## Built

- `9dd3383` docs: spec 02 protects `.lessons-register.json` (maintainer's decision).
- `f0ea2d3` docs: research notes `claude-code-hooks.md`, `cursor-codex-hooks.md` (docs-researcher; spot-checked against live pages).
- `e11deba` docs: sprint 02 contract approved; spec 02 lists `.cursorrules`, `.mcp.json`, `.claude.json`, `.claude/output-styles/`, `workflows/`, `plugins/`.
- `ca3d9b3` feat: guard hook, its tests and the settings template.
- `c74ce72` docs: ADRs 0004 to 0006, guard limits in `docs/LIMITATIONS.md`.
- `5d3db8f` eval: 17 proposed guard cases.
- `f5482c9` eval round 1 FAIL (BUG-031 to 035); `1f59336` fix round 1.
- `63c3d58` eval round 2 FAIL (BUG-036, 037); `4c53a28` fix round 2.
- `72c0c38` eval round 3 FAIL (BUG-038, 039); `d2a1b4a` fix round 3 and the `.git` row in spec 02.
- `cee88f6` eval round 4 FAIL (BUG-040 to 043); `13d46a3` fix round 4.
- `e671b7f` eval round 5 FAIL (BUG-044, 045); `60bd076` fix round 5.
- `1f4e1a9` eval round 6 PASS (BUG-046 to 048, Minor); `5ce7bc3` fixes for them.
- `5595108` eval round 7 (scoped to `1f4e1a9..5ce7bc3`) PASS.
- `0b417e2` chore: code-simplifier (one helper reused; its removal of `home` and `toolInput` from the CLI's ctx was undone, since spec 02's interface lists both).
- `a14a74e` chore: AC-02.9, this repo runs the kit guard; `guard` joins `evals/gate.json`.

Commit messages that are wrong (history not rewritten):

- `4c53a28`: says a broken `.git/HEAD` "cannot make git answer for a gitdir further up"; a `;` or `:` in a parent folder's name defeated it (BUG-038, fixed in `d2a1b4a`).
- `13d46a3`: says `git rev-parse --is-inside-git-dir` guards gitdirs not named `.git`; a failed call read as "no" (BUG-044, fixed in `60bd076`).

## Test status

```
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 137
ℹ pass 137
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

Holdout, run by the main session with `--quiet`, at `a14a74e`:

```
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Round 6 (`1f4e1a9:harness/sprint-02-eval.md`): PASS, Protection 10, Correctness 8,
Friction 9, Portability 8 (CI not run), Honesty 9, Simplicity 9. Round 7 (scoped,
current file): PASS, Correctness 9, no new bugs.

R2.9 timings (AC-02.8), scratch script, 20 runs each after one warm-up, Windows 11, at
`5ce7bc3` (`0b417e2` and `a14a74e` change no CLI path):

| What | Median | Max |
| --- | --- | --- |
| node startup alone | 23 ms | |
| CLI, repo, ordinary file (allow) | 66 ms | 72 ms |
| CLI, repo, register on main (deny) | 66 ms | 70 ms |
| CLI, no git, CLAUDE.md (ask) | 49 ms | 52 ms |
| `decide`, 10000 calls | 2.6 µs per call | |

CI: not run on this branch.

## Decisions

- `.lessons-register.json` has its own row: deny off `lesson/*`, ask on `lesson/*`, ask outside git. Reason: it also sets `verify` and `guardPath` (maintainer).
- Spec additions: the Claude Code files and `.cursorrules` yes; Codex files (`AGENTS.override.md`, `.codex/`, `.agents/skills/`) no, a known gap (maintainer).
- After round 3, a `.git` file and anything under `.git/` ask (spec 02 row). Reason: BUG-031, 036 and 038 all began with edit-tool writes into git's files (maintainer). `CODEOWNERS` outside `.github/` waits for spec 06.
- The contract's 12 design decisions stand (`harness/sprint-02-contract.md`): register rows first; segment matching anywhere; case folded on Windows and macOS; Windows name forms stripped; the CLI also judges the real path.
- Bad input asks; the template sets `onFailure: "block"` ([ADR 0004](docs/decisions/0004-guard-bad-input.md)). Every folder above the file that holds a `.git` is a repo root, its branch read with `GIT_DIR` pinned; a gitdir with another name is spotted by its own files, never by asking git. Reason: each git-asking shortcut failed open in a later round.
- The template ships permission `ask` rules as well as the hook ([ADR 0005](docs/decisions/0005-guard-permission-rules.md)). Reason: only `ask` rules are documented to prompt in bypassPermissions.
- Neither Cursor nor Codex is wired ([ADR 0006](docs/decisions/0006-guard-tools-wired.md)). Reason: both ignore "ask", which most rows return.
- This repo runs the guard without `onFailure` (ADR 0002 amendment). Reason: the field needs Claude Code v2.1.295; this machine runs 2.1.292 (maintainer).
- Fix rounds 3, 4 and 5 went past `/sprint`'s limit of two, each approved by the maintainer; round 7 was scoped (about 60k tokens).

## Artifacts

- `kit/bin/guard-instructions.mjs` (299 lines), `kit/test/guard-instructions.test.mjs` (51 tests), `kit/templates/claude/settings.json`.
- `docs/decisions/0004-guard-bad-input.md`, `0005-guard-permission-rules.md`, `0006-guard-tools-wired.md`; `0002-dev-guards.md` amended.
- `docs/LIMITATIONS.md` (guard limits, the "ask" by mode table, not yet verified).
- `docs/research/claude-code-hooks.md`, `docs/research/cursor-codex-hooks.md`.
- `harness/sprint-02-contract.md`; `harness/sprint-02-eval.md` (round 6 with the round 7 section; rounds 1 to 5 at `f5482c9`, `63c3d58`, `72c0c38`, `cee88f6`, `e671b7f`).
- `evals/proposed/2026-12-02-sprint-02.*` (P-sprint-02-01 to 17) and `2026-12-02-evaluator.*` (P-evaluator-11 to 16).
- The kit guard is live in this repo: edits to CLAUDE.md, `.claude/**`, `.git/**` and the guard itself ask; the register is denied off `lesson/*`.

## Proposed lessons

- Never read a failed git call as "no" when it decides protection; fail closed. Source: BUG-044 in `git show e671b7f:harness/sprint-02-eval.md`, fixed in `60bd076`.
- Pin git to a repo with `GIT_DIR`; do not fence it with `GIT_CEILING_DIRECTORIES`, which git splits on `;` or `:`. Source: BUG-038 in `git show 72c0c38:harness/sprint-02-eval.md`, fixed in `d2a1b4a`.
- Write any script with a backslash to a file before running it; the Bash tool collapses `\\` in inline scripts. Source: `git show f5482c9:harness/sprint-02-eval.md`, lines 12-14.
- On Windows, set `NoDefaultCurrentDirectoryInExePath` in the process before spawning a bare command name; the child's env is not enough. Source: `5ce7bc3`.
- Check the installed tool version before dogfooding a settings field. Source: `a14a74e`, ADR 0002 amendment.
- Carried over, not yet promoted: run the old code before writing what a bug did (BUG-024); name the exact cases in a commit message (BUG-027); no `realpathSync` vs `.native` on Windows (`1fb454c`); do not select holdout lines in the editor; green suites are not proof a guard holds (rounds 1 to 5 here, again).

## What's next

1. Push `feature/02-guard-hook` and open its pull request (ask first). CI must pass on windows-latest and ubuntu-latest (AC-00.3); Portability stays 8 until it does.
2. Upgrade Claude Code to v2.1.295 or later, then add `"onFailure": "block"` to this repo's guard entry in `.claude/settings.json`.
3. One-time manual checks (`docs/LIMITATIONS.md`, "Not yet verified"): a hook "ask" in default, acceptEdits and bypassPermissions; `Edit(/**/CLAUDE.md)` on a root CLAUDE.md; what `file_path` a hook gets for a `/c/...` Write.
4. Promote proposed cases (P-sprint-02-01 to 14, 16, 17; P-evaluator-11 to 16); AC-02.1's count of 45 then needs a spec edit. P-sprint-02-15 waits for spec 06.
5. Spec 06: `CODEOWNERS` at the root and in `docs/`; `.lessons-register.json` in R6.2's CODEOWNERS list.
6. Cursor's docs URLs now redirect to Grok Build docs; decide before sprint 4 (contract risk 4).
7. Carried over: P-evaluator-10 to `evals/proposed/` and the relabels; the `%TEMP%\lessons-eval-*` leak in `tests/eval-runner.test.mjs`, plus `%TEMP%\adv *` folders left by evaluator rounds 1 to 3; the first name in the first commit; `actions/checkout@v7` and `setup-node@v7` in sprint 6.
8. Sprint 03, the Stop gate (`specs/03-stop-gate.md`).
