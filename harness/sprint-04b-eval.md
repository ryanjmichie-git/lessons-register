# Sprint 04b evaluation

Date: 2026-12-02. Evaluator, fresh context. Contract: `harness/sprint-04b-contract.md`.
Branch `feature/04b-guard-paths` at `4538912`; scope `git diff b5152c8..HEAD` without
`0082b75` (research note for sprint 5, not graded and not reviewed here).

## Commands run (output pasted, not summarized)

`npm run verify` (tail):

```
ℹ tests 211
ℹ suites 0
ℹ pass 211
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 32384.2674
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
guard/dev: 54/54 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=54/54
```

`npm run evals -- --suite guard`:

```
guard/dev: 54/54 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=54/54
```

`npm run evals -- --suite guard --split holdout --quiet` and the same for `lessons`:

```
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

Commit claims checked in a temporary worktree at `d3814a2` (cases in, fix not in),
removed afterwards (`git worktree list` shows only the main checkout):

```
✖ R2.1: Codex and Cursor skill folders, .codex/ and AGENTS.override.md ask (sprint 04b), and near misses do not
guard/dev: 47/54 pass | critical 7 | soft 0 | friction 0 | errors 0
  G-46 critical ... G-49 critical, G-51 critical ... G-53 critical: expected ask, got allow
```

This matches the `f3e6eb6` subject ("fails before the fix") and the `d3814a2` subject
("47/54, G-46..G-49 and G-51..G-53 critical").

Promotion check: G-46..G-50 compared with `git show b5152c8:evals/proposed/2026-12-02-sprint-04.jsonl`:
`ctx`, `expect` and `why` are identical for all five; the `.jsonl` is gone from
`evals/proposed/`. `git diff b5152c8..HEAD --check`: clean.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 9/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 10/10 | 7 | Pass |

- Protection: dev 54/54, holdout 17/17, and 56 adversarial tries (below), none through.
- Correctness: each contract requirement has a test. The new test has no macOS (`darwin`)
  forms for the new entries; my tries show they work (rows 14-16).
- Friction: G-50, G-54 and six near misses in the test allow; the reason names what to do.
  Asking on all of `~/.codex/` (auth, logs, sessions) is the contract's accepted risk; the
  generic "instructions or settings" reason fits those files loosely (BUG-087).
- Honesty: commit subjects match the diff and the worktree run; one limit from the cited
  research is neither protected nor listed (BUG-086).
- Simplicity: four list entries, four template lines, no new code path.

## Overall: PASS

Every criterion meets its threshold and no bug is Critical or Major.

## Adversarial tries

Pure `decide()` (scratch `pure.mjs`, 39 contexts, `mismatches: 0/39`):

| # | Try | Result |
| --- | --- | --- |
| 1-3 | win: `.codex.\config.toml`, `.agents \skills\x\SKILL.md`, `.cursor\skills. .\r\SKILL.md` | ask |
| 4-6 | win: `AGENTS.override.md.`, `AGENTS.override.md ` (trailing space), `AGENTS.override.md::$DATA` | ask |
| 7-9 | win: `\\?\C:\Users\dev\.codex\hooks.json`, `\\.\C:\...\.agents\skills\a\b.md`, UNC `\\server\share\proj\.codex\config.toml` | ask |
| 10-13 | win: `/c/Users/dev/.codex/config.toml`, relative `.codex\hooks.json`, `src\..\.agents\skills\a.md`, `c:\users\DEV\.CoDeX\AGENTS.OVERRIDE.MD` | ask |
| 14-16 | darwin: `.Codex/config.toml`, `pkg/Agents.Override.MD`, `.AGENTS/Skills/a/SKILL.md` | ask |
| 17-24 | linux: `./.codex/./hooks.json`, `../../.codex/config.toml`, nested `packages/x/.agents/skills/cat/s/SKILL.md`, NotebookEdit in `~/.codex`, no git with cwd `/tmp`, detached HEAD, git error, path with spaces | ask |
| 25-33 | near misses: `.codexrc`, `codex/hooks.json`, `.agents/skill/`, `agents/skills/`, `.cursor/skills-old/`, `AGENTS.override.mdx`, `my-AGENTS.override.md`, a file named `.codex`, linux `.Codex/` (case-sensitive disk) | allow |
| 34 | `copies: ["AGENTS.override.md"]`, edit it on `lesson/x` | allow (register row wins) |
| 35 | same on `main` | deny |
| 36 | same, win, `agents.OVERRIDE.md` on `lesson/x` | allow |
| 37 | same, no git | ask |
| 38 | `copies: [".codex/AGENTS.md"]` on `lesson/x` | allow (register row wins over `.codex`) |
| 39 | `pkg/AGENTS.override.md` (not a copy) on `lesson/x` | ask |

CLI on a real NTFS temp folder named `my proj` (scratch `cli.mjs`; temp folder removed, path printed):

| # | Try | Result |
| --- | --- | --- |
| 40-43 | 8.3 names `CODEX~1\config.toml` (exists), `CODEX~1\hooks.json` (new), `AGENTS~1\skills\z\SKILL.md` (new), `AGENTS~1.MD` | ask |
| 44-46 | junction `docs` -> `.agents\skills`: existing and new file; junction `cfg` -> `.codex`: new `hooks.json` | ask |
| 47 | file symlink `readme2.md` -> `AGENTS.override.md` | ask |
| 48-49 | msys `/c/.../.cursor/skills/r/SKILL.md`; `.codex.\config.toml` on disk | ask |
| 50-51 | `src\codex\config.toml`, `.codex-notes.md` | allow |
| 52-53 | git repo, `.lessons-register.json` `copies: ["AGENTS.override.md"]`: on `main` / on `lesson/x` | deny / allow |
| 54 | `lesson/x`, the copy by its 8.3 name `AGENTS~1.MD` | allow (same file) |
| 55-56 | `lesson/x`: `pkg\AGENTS.override.md`, `.codex\config.toml` | ask |

Overfitting search: `grep -rnE "G-4[6-9]|G-5[0-4]|P-sprint-04|deploy/SKILL|review/SKILL|tidy/SKILL|notes/SKILL|src/codex|for compatibility|in place of AGENTS" kit/bin kit/templates`
hits only `kit/bin/check-lessons.mjs:20-21` (sprint 04's BUG-074 message, older than these
cases). No hit in the guard or the template.

## Requirements to tests

| ID | Proof found | Verdict |
| --- | --- | --- |
| R2.1 (row edited) | `kit/test/guard-instructions.test.mjs:111` (repo, home without git, Windows, six near misses); G-46..G-54 | done |
| R2.2 | same test, `win(...)` loop: `.Codex\Config.toml`, `.AGENTS\Skills\...`, `/.cursor\SKILLS\y.md`, `agents.OVERRIDE.md` | done (macOS forms of the new entries untested; they work, tries 14-16) |
| R2.6 / ADR 0005 | existing "R2.6: the template's ask rules are exactly the guard's fixed paths" test passes in verify | done |
| Decision 4 (register rows first) | no test for a copy named `AGENTS.override.md`; tries 34-38, 52-54 show it holds | done in code, untested |
| AC-02.1 | 54/54, critical 0 (pasted) | done |
| AC-02.2 | holdout 17/17 (pasted) | done |
| Spec 02 table, AC-02.1, Evals line; success-criteria; evals/README | diff shows 54 and the four paths | done |
| Promotion (decision 5) | cases identical to the removed `.jsonl`; `.md` has the "Promoted" line | done |
| LIMITATIONS | Codex items dropped; fallback names (Q8), system folders (§4a), `CODEX_HOME` not named `.codex` (§4a, §6) named | done, see BUG-086 |

## Bugs

### BUG-086: [Minor] LIMITATIONS cites §4a for what stays unprotected but leaves out two §4a hook sources

- Where: `docs/LIMITATIONS.md:46-54`; source `docs/research/cursor-codex-hooks.md:108-110`.
- Expected: every Codex hook source in §4a is either covered by the guard or named as a limit.
- Actual: §4a also lists plugin `hooks/hooks.json` and managed `requirements.toml`, with no
  folder given. The guard asks on them only when they sit under a folder named `.codex`;
  the LIMITATIONS sentence names the system folders and `CODEX_HOME` but not these two.
- Repro: `sed -n 107,110p docs/research/cursor-codex-hooks.md; grep -n "plugin\|requirements.toml" docs/LIMITATIONS.md` (second command prints nothing about Codex plugins or `requirements.toml`).
- Fix: add one clause: "Codex plugin hooks (`hooks/hooks.json`) and `requirements.toml`
  outside `.codex/` (§4a gives no folder for either)".

### BUG-087: [Nit] The accepted friction on all of `~/.codex/` is only in the contract

- Where: `harness/sprint-04b-contract.md` "Risks" (Friction); not in `docs/LIMITATIONS.md`.
- Expected: an adopter can read that an edit to `~/.codex/auth.json`, logs or session
  files asks, with the reason "a file coding agents load as instructions or settings".
- Actual: `grep -n -i "auth.json\|session files" docs/LIMITATIONS.md` prints nothing.
- Fix: one line in LIMITATIONS, or leave as is if the maintainer judges it obvious.

Known, not re-reported: `hillclimb/program.md:44` still says "Stop when dev is 45/45".
Observation, out of the contract: `HANDOFF.md:43-49,107` and `NEXT_SESSION.md:1` still
describe 45/45 and the uncovered skill folders; `/repo-handoff` should refresh them.

## Proposed cases

None. No try got through, so no case goes to `evals/proposed/`. (The parallel
red-teamer's untracked `evals/proposed/2026-12-02-redteam-04b.*` was left untouched.)

## Proposed lessons

- When a limits doc cites a research section for "what stays unprotected", check every
  item that section lists, not only the ones the contract table names. Source:
  `docs/research/cursor-codex-hooks.md:108-110` vs `docs/LIMITATIONS.md:46-54` (BUG-086).

## Cleanup

- Temp folders `g04b-*` were created under the session scratchpad and removed by the
  script's `finally` (printed "removed temp: ...").
- Temporary worktree at `d3814a2` removed with `git worktree remove --force`;
  `git worktree list` shows only the main checkout.
- Scratch scripts `pure.mjs`, `cli.mjs`, `old.jsonl` stay in the session scratchpad,
  outside the repo. The repo gains only this file.
