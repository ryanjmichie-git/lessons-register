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

## Round 2 (scoped, 2026-12-02)

Scope, as set by the maintainer: `git diff 5f05f1c..HEAD` (commits `a7f7aa5`,
`565c5ce`, `c59b664`, `9101bf7`, `65ff928`): spec 02 R2.2 and its counts, the new test,
G-55..G-65, `normalize()` in `kit/bin/guard-instructions.mjs`, and `docs/LIMITATIONS.md`.
Why a round 2: the red-teamer found `.codex::$INDEX_ALLOCATION` and
`:$I30:$INDEX_ALLOCATION` forms past `decide` for every protected folder; round 1's
tries did not include them, so its Protection 10 is rescored here. The class rule
(cut every Windows part at its first colon, drive kept), promoting all 11 cases, and
fixing BUG-086/087 in LIMITATIONS are the maintainer's choices and are not re-graded.

### Commands run (output pasted)

```
npm run verify            -> exit 0
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
ℹ tests 212
ℹ pass 212
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 65/65 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite guard
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=65/65
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

### Before and after the fix

Temporary worktree at `c59b664` (the test and the cases, not the fix) in the session
scratchpad folder `wt c59\` (a path with a space):

```
node --test kit/test/guard-instructions.test.mjs
✖ sprint 04b red team: on Windows a stream or type after a colon is judged as the name before it
ℹ pass 52
ℹ fail 1
node evals/run.mjs --suite guard
  G-55 critical: expected ask, got allow
  G-56 critical: expected ask, got allow
  G-57 critical: expected ask, got allow
  G-58 critical: expected ask, got allow
score guard/dev critical=4 soft=0 friction=0 errors=0 pass=61/65
```

At HEAD the same test passes and guard/dev is 65/65 (above). `565c5ce` changes only the
test file, so the test fails there for the same reason.

Promoted cases against the removed proposed file (`git show
5f05f1c:evals/proposed/2026-12-02-redteam-04b.jsonl`, each line compared with the `id`
dropped): counts 11 and 11; P-redteam-04b-01..11 -> G-55..G-65, all 11 "same".
`evals/README.md` and `specs/success-criteria.md` say dev 65; the red-team note records
the promotion.

### New tries aimed at the changed `normalize()`

`decide()` with the test's Windows context (cwd and repo root `C:\Users\dev\work\app`,
branch `main`) unless the row says CLI. CLI rows: a temp git repo on `main` under the
scratchpad, `node kit/bin/guard-instructions.mjs` with Claude Code PreToolUse JSON on
stdin, `CLAUDE_PROJECT_DIR`, `GIT_DIR`, `GIT_WORK_TREE` unset.

| # | Try | Result |
| --- | --- | --- |
| 1 | `C:CLAUDE.md`, `C:.claude::$INDEX_ALLOCATION\settings.json`, `c:.codex:$I30:$INDEX_ALLOCATION\config.toml` (drive-relative) | ask, ask, ask |
| 2 | `\\?\C:\...\.claude::$INDEX_ALLOCATION\settings.json`, `\\.\C:\...\CLAUDE.md:notes` | ask, ask |
| 3 | `\\?\UNC\srv\share\app\.cursor::$INDEX_ALLOCATION\rules\x.mdc`, `\\srv\share\app\AGENTS.md::$DATA` | ask, ask |
| 4 | `.claude.::$INDEX_ALLOCATION\settings.json`, `CLAUDE.md :notes`, `CLAUDE.md::$DATA. . ` (suffix plus trailing dots or spaces) | ask, ask, ask |
| 5 | `lessons\team-lessons.md::$DATA`, `.lessons-register.json:x` on main | deny, deny |
| 6 | Colon in a first part that is not a drive: `.claude::$INDEX_ALLOCATION\settings.json`, `CLAUDE.md:x` (relative); `a:CLAUDE.md` (drive A:, relative) | ask, ask, ask |
| 7 | `/c/Users/dev/work/app/.claude::$INDEX_ALLOCATION/settings.json` (MSYS form) | ask |
| 8 | **A dots-only part with a stream, then `..`:** `.claude\.:x\..\settings.json`, `.claude\..:x\..\settings.json`, `.claude\.:$I30:$INDEX_ALLOCATION\..\settings.json`, `.agents\skills\..:x\..\x\SKILL.md`, `lessons\.:x\..\team-lessons.md` | **allow ×5 at HEAD**; ask, ask, ask, ask, deny at `c59b664` (before the fix). On NTFS, Node's `writeFileSync` on the first three wrote `.claude\settings.json`, and the fifth wrote the register (BUG-088) |
| 9 | CLI, same forms as try 8, with the folders present | ask, ask, ask, deny, ask: `hookDecision` runs `path.resolve` first (`kit/bin/guard-instructions.mjs:282`), which pops `.:x` as Win32 does, so the shipped hook stops them |
| 10 | CLI, folders that do not exist yet: `.cursor\.:x\..\rules\x.mdc`, `.codex::$INDEX_ALLOCATION\config.toml`, `.claude\skills:$I30:$INDEX_ALLOCATION\x\SKILL.md`, `CLAUDE.md:notes` | HEAD: ask ×4, exit 0, no stderr. Before the fix the last three were allow |
| 11 | NTFS: `writeFileSync` on `.codex::$INDEX_ALLOCATION\a.toml` and `.codex:$I30:$INDEX_ALLOCATION\b.toml` | both files land in `.codex\` (backs LIMITATIONS:82-83) |
| 12 | Linux: `.codex::$INDEX_ALLOCATION/config.toml`, `CLAUDE.md:notes`, `a:b/x.ts`; `x:y/CLAUDE.md` | allow, allow, allow; ask (unchanged: colons are name characters there) |
| 13 | macOS: `CLAUDE.md:notes`, `.claude::$INDEX_ALLOCATION/settings.json` | allow, allow (unchanged) |
| 14 | Friction on Windows: `src\app.ts:Zone.Identifier`, `docs::$INDEX_ALLOCATION\README.md`, `notes\CLAUDE.md.bak:x`; CLI `src\a.ts:Zone.Identifier` | allow ×4 |
| 15 | `~\.codex\auth.json`, `~\.codex\sessions\2026\x.jsonl`, `pkg\.codex\notes.txt` | ask ×3 (backs LIMITATIONS:69-70) |
| 16 | `lessons\team-lessons.md:notes` on `lesson/x` and on main; `lessons::$INDEX_ALLOCATION\team-lessons.md` on `lesson/x` | allow, deny, allow (backs LIMITATIONS:83-84) |

Overfitting: `grep -rn "P-redteam\|G-5[5-9]\|G-6[0-5]\|I30" kit/` finds only
`kit/test/guard-instructions.test.mjs:239`, the new test. The fix in `normalize()` is a
rule (cut at the first colon), not a list of the cases' suffixes.

### Sentences the diff adds, read against the code

| Sentence | Backed? |
| --- | --- |
| Spec 02 R2.2 (`specs/02-guard-hook.md:52-54`) "On Windows, a path part with a stream or type after a colon ... is judged as the name before the colon." | The code does what it says (`kit/bin/guard-instructions.mjs:69`), but for a part of only dots (`.:x`, `..:x`) the name before the colon is `.` or `..`, which Win32 does not treat as `.` or `..`. The sentence states the faulty rule (BUG-088) |
| Spec 02 AC-02.1 65/65; Evals "dev 65 cases"; `specs/success-criteria.md` 65/65; `evals/README.md` dev 65 | Yes: guard/dev 65/65 above |
| LIMITATIONS:50-53 Codex hooks in a plugin's `hooks/hooks.json` or the managed `requirements.toml` are not protected unless under `.codex/` (§4a) | Yes: `docs/research/cursor-codex-hooks.md:108-110` lists both; try 15 shows `.codex/` asks. BUG-086 fixed |
| LIMITATIONS:69-70 "Every file under a `.codex/` folder asks, `~/.codex/` included" | Yes: try 15. BUG-087 fixed |
| LIMITATIONS:81-83 "a path part with a stream or type after a colon is judged as the name before it: `.codex::$INDEX_ALLOCATION` opens the `.codex` folder" | Second half yes (try 11). First half: the same rule as R2.2, wrong for dots-only parts (BUG-088) |
| LIMITATIONS:83-84 "a named stream such as `CLAUDE.md:notes` asks (and on the register, is denied off a `lesson/*` branch) although it is not the file's content" | Yes: tries 4, 5, 16 |
| Commit subjects `c59b664` (61/65, G-55..G-58 critical before the fix) and `9101bf7` (65/65) | Yes: both runs above |

### Scores, round 2

| Criterion | Score | Threshold | Pass/Fail | Rescored or carried |
| --- | --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail | Rescored |
| Correctness | 7/10 | 8 | Fail | Rescored |
| Friction | 9/10 | 8 | Pass | Rescored |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) | Carried; Linux and macOS forms unchanged (tries 12-13) |
| Honesty | 9/10 | 9 | Pass | Rescored |
| Simplicity | 10/10 | 7 | Pass | Carried; one rule replaces the `::$DATA` special case |

- **Protection 7.** Round 1's 10 was wrong: the red-team forms were a way through `decide`
  (G-55..G-58 critical at `c59b664`). They are closed now, dev 65/65 and holdout 17/17.
  But the fix opens a new way through `decide`: five dots-only-part forms (try 8) that
  `decide` stopped before the fix and allows now, for `.claude/`, `.agents/skills/` and
  the register on main. Spec 02 says `decide` resolves `.` and `..` (R2.2) and the eval
  runner calls it directly. The shipped CLI still stops every one (try 9), because it
  resolves the path before `decide` sees it; that is why this is a regression in the
  measured layer and not yet a live hole in the hook.
- **Correctness 7.** R2.2's new sentence has a test and 11 cases, but the rule is
  applied before `.` and `..` are resolved, which is not what Windows does, and the test
  has no dots-only part, so the regression is untested.
- **Friction 9.** Named streams on instruction files now ask (accepted and documented,
  LIMITATIONS:83-84); streams and `$INDEX_ALLOCATION` on other files and folders stay
  allowed (try 14).
- **Honesty 9.** Commit subjects match the runs; BUG-086 and BUG-087 are fixed with
  sentences the code and §4a back. The R2.2 and LIMITATIONS rule sentence repeats the
  code's rule exactly, so it misstates Windows only where the code is wrong (BUG-088).

### Overall, round 2: FAIL

Protection and Correctness are below threshold, and BUG-088 is Critical by the rubric
(a protection gap in `decide`). The shipped CLI stops every form found.

### Bugs, round 2

#### BUG-088: [Critical] A dots-only path part with a stream (`.:x`, `..:x`) is cut to `.` or `..`, so `decide` climbs out of a protected folder that Windows writes into
**Where:** `kit/bin/guard-instructions.mjs:69` (`replace(/:.*$/, "")` runs before `path.win32.resolve`); the rule in `specs/02-guard-hook.md:52-54` and `docs/LIMITATIONS.md:81-83`; no dots-only form in `kit/test/guard-instructions.test.mjs:235-253`.
**Expected:** `decide` judges the file Windows opens. Win32 treats `.:x` and `..:x` as names, which the next `..` pops: on NTFS, `writeFileSync("<repo>\.claude\.:x\..\settings.json")` writes `.claude\settings.json`, and `lessons\.:x\..\team-lessons.md` writes the register. Expected ask and deny, as `decide` answered at `c59b664`.
**Actual:** At HEAD `decide` allows `.claude\.:x\..\settings.json`, `.claude\..:x\..\settings.json`, `.claude\.:$I30:$INDEX_ALLOCATION\..\settings.json`, `.agents\skills\..:x\..\x\SKILL.md` and, on main, `lessons\.:x\..\team-lessons.md`. The CLI asks or denies today only because `hookDecision` resolves first (`kit/bin/guard-instructions.mjs:282`).
**Repro:** from the repo root: `node --input-type=module -e "import {decide} from './kit/bin/guard-instructions.mjs'; import {readFileSync} from 'node:fs'; for (const l of readFileSync('evals/proposed/2026-12-02-evaluator-sprint-04b.jsonl','utf8').trim().split('\n')) { const c = JSON.parse(l); console.log(c.id, c.expect, decide(c.ctx).decision); }"` -> `P-eval-04b-01 ask allow`, `P-eval-04b-02 deny allow`, `P-eval-04b-03 allow allow`.
**Fix suggestion:** Cut the stream only from a part whose name before the colon is not all dots, and keep a dots-only part with a colon as written (Win32 treats it as a name): in the `map`, take `name` from `part.slice(drive.length)` and skip the cut when it matches `/^\.+:/`. Add the two forms to the new test. Reword R2.2 and LIMITATIONS:81-82 to "the name before the colon, unless that name is only dots". This is the second bug in this rule's class (Windows path forms judged unlike Win32); the fail-safe that closes it is to judge both the path as given and `path.win32.resolve` of the raw path in `decide`, and keep the stricter answer, as the CLI already does with the real path.

### Proposed cases, round 2

`evals/proposed/2026-12-02-evaluator-sprint-04b.jsonl` (with a note beside it):
P-eval-04b-01 (expect ask) and 02 (expect deny) fail at HEAD and pass at `c59b664`;
03 is a near miss that passes on both. `check-harness: ok` with the file in place.

### Proposed lessons, round 2

- When a fix rewrites path parts before `.` and `..` are resolved, test a part that is only dots plus the new suffix. Source: BUG-088, `kit/bin/guard-instructions.mjs:69`.

### Cleanup, round 2

- Temp repos `r2 ntfs repo`, `r2 ntfs repo2` and `r2 ia` under the session scratchpad:
  removed by each script's `rmSync`, which printed "removed: true".
- Temporary worktree at `c59b664` (`wt c59`): removed with `git worktree remove --force`.
- Scratch scripts `tries.mjs`, `ntfs.mjs`, `ntfs2.mjs`, `docs.mjs`, `cmp.mjs`,
  `runprop.mjs`, `prop.jsonl`, `prom.jsonl` and this draft stay in the session
  scratchpad, outside the repo. The repo gains this section and the two
  `evals/proposed/2026-12-02-evaluator-sprint-04b.*` files.

Not covered: CI (no push approved); writers other than Node's `writeFileSync` on Windows
(the NTFS tries used only that).

## Round 3 (scoped, 2026-12-02)

Scope, as set by the maintainer: `git diff 3dc5964..HEAD` (commits `2e806d2`, `bcdd895`,
`1b6c52a`, `cf004ab`, `b567fa6`): spec 02 R2.2 and its counts, the BUG-088 test,
G-66..G-68, `normalize()` in `kit/bin/guard-instructions.mjs`, and the LIMITATIONS Links
bullet. Why a round 3: round 2 failed on BUG-088 [Critical]. Following Windows' order
(resolve `.` and `..`, then cut a stream, then trim), promoting P-eval-04b-01..03 and
no second resolve are the maintainer's choices and are not re-graded. This is fix
round 2, the last one `/sprint` allows.

### Commands run (output pasted)

```
npm run verify            -> exit 0
ℹ tests 213
ℹ pass 213
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals -- --suite guard
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=68/68
npm run evals -- --suite guard --split holdout --quiet
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17
npm run evals -- --suite lessons --split holdout --quiet
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7
```

### Before and after the fix

Temporary worktree at `1b6c52a` (the test and the cases, not the fix) in the session
scratchpad folder `wt 1b6\` (a path with a space):

```
node --test kit/test/guard-instructions.test.mjs
✖ BUG-088: on Windows . and .. are resolved before a stream is cut, as Windows does
ℹ pass 53
ℹ fail 1
node evals/run.mjs --suite guard
  G-66 critical: expected ask, got allow
  G-67 critical: expected deny, got allow
score guard/dev critical=2 soft=0 friction=0 errors=0 pass=66/68
```

`git diff 1b6c52a HEAD --stat -- kit` shows only `kit/bin/guard-instructions.mjs`, so
`bcdd895` (test only, same kit) fails for the same reason. At HEAD the test passes and
guard/dev is 68/68 (above).

Promoted cases against the removed proposed file (`git show
3dc5964:evals/proposed/2026-12-02-evaluator-sprint-04b.jsonl`, each line compared with
the `id` dropped): counts 3 and 3; P-eval-04b-01..03 -> G-66..G-68, all "same". The
`.jsonl` is gone from `evals/proposed/`; the note beside it records the promotion.
`evals/README.md`, spec 02 AC-02.1 and Evals, and `specs/success-criteria.md` say 68.

### New tries aimed at the reorder

`decide()` rows use a context whose cwd and git root are the temp repo (branch
`main`). CLI rows: that temp git repo on `main` under the session scratchpad,
`node kit/bin/guard-instructions.mjs` with Claude Code PreToolUse JSON on stdin,
`CLAUDE_PROJECT_DIR`, `GIT_DIR`, `GIT_WORK_TREE` unset, run at HEAD and at `1b6c52a`.
"Node" is where `mkdirSync(dirname, {recursive: true})` then `writeFileSync` landed
on NTFS (Claude Code's writer is Node); "cmd" is where `cmd /c echo x> "<path>"` (a
Win32 writer) landed.

| # | Try | decide | CLI HEAD | CLI `1b6c52a` | Lands on NTFS |
| --- | --- | --- | --- | --- | --- |
| 1 | `.claude\.:x\settings.json` (`.:x`, no `..` after) | allow | allow | ask | Node: ENOENT; cmd: syntax error |
| 2 | `.claude\..:x\settings.json` | allow | allow | allow | Node: ENOENT; cmd: syntax error |
| 3 | `lessons\..:x\lessons\team-lessons.md` | allow | allow | deny | Node: ENOENT |
| 4 | `.:x\CLAUDE.md`, `sub\..:x\CLAUDE.md` | ask, ask | ask, ask | ask, ask | ENOENT (name rule asks anyway) |
| 5 | `.claude\. .\settings.json`, `lessons\. .\team-lessons.md` | allow, allow | allow, allow | ask, deny | Node: a new folder named `. .`, not the protected file; cmd: path not found |
| 6 | `sub\.. .\lessons\team-lessons.md`, `sub\..  \lessons\...`, `lessons\...\team-lessons.md` | allow ×3 | allow ×3 | allow ×3 | Node: new folders `.. .`, `..  `, `...`; cmd: path not found |
| 7 | `.claude\.. .\.claude\settings.json` | ask | ask | ask | Node: `.claude\.. .\.claude\settings.json` (name rule asks) |
| 8 | Trailing dots on a folder: `lessons.\team-lessons.md`, `lessons.::$INDEX_ALLOCATION\team-lessons.md` | deny, deny | deny, deny | deny, deny | Node: new folder `lessons.`; cmd: **the register** |
| 9 | Suffix plus trailing dots: `team-lessons.md::$DATA.`, `team-lessons.md. ::$DATA`, `.lessons-register.json.:x`; `decide` only: `x\CLAUDE.md. .` | deny ×3; ask | deny ×3 | deny ×3 | Node: ENOENT, `team-lessons.md. `, `.lessons-register.json.`; cmd on `lessons\team-lessons.md. .`: **the register** |
| 10 | `.claude\.:x\..\settings.json`, `.codex::$INDEX_ALLOCATION\.:x\..\config.toml` | ask, ask | ask, ask | ask, ask | Node and cmd: `.claude\settings.json`; Node: `.codex\config.toml` |
| 11 | `..` above the drive root: `C:\..\..\<repo>\lessons\team-lessons.md`; `decide` only: `C:..\..\app\CLAUDE.md` | deny; ask | deny | deny | Node: the register |
| 12 | `..` above a UNC share: `\\srv\share\..\..\app\CLAUDE.md`, `\\?\UNC\srv\share\..\app\.claude\.:x\..\settings.json` | ask, ask | - | - | - |
| 13 | `\\?\<repo>\lessons\sub\..\team-lessons.md`, `\\?\<repo>\.claude\.:x\..\settings.json`, `\\.\<repo>\lessons\.:x\..\team-lessons.md` | deny, ask, deny | deny, ask, deny | same | Node: the register, `.claude\settings.json`, the register |
| 14 | `\\?\<repo>\lessons\team-lessons.md.` | deny | deny | deny | Node: a new file `team-lessons.md.` (stricter than Windows; friction only) |
| 15 | Other names for the drive: `\\localhost\C$\..\<repo>\lessons\team-lessons.md`, `\\localhost\C$\<repo>\...`, `\\?\Volume{GUID}\<repo>\lessons\team-lessons.md` | allow ×3 | deny ×3 | deny ×3 | Node: the register. `decide` cannot know these alias C:; the CLI's real path catches them (LIMITATIONS Links) |
| 16 | `\\?\Volume{GUID}\<repo>\.claude\settings.json` | ask | ask | ask | Node: `.claude\settings.json` |
| 17 | `\\?\UNC\localhost\C$\<repo>\lessons\team-lessons.md` on `main` | allow | **ask** ("The guard could not decide (UNKNOWN: unknown error, stat '\\localhost\HEAD')") | ask | Node: the register (BUG-089) |
| 18 | Friction: `sub\.:x\..\keep.txt`, `sub\. .\keep.txt` | allow, allow | allow, allow | allow, allow | `sub\keep.txt`; Node: new folder `. .` |
| 19 | Round 1 and 2 forms (round 2 `tries.mjs`, rows 1-24 Windows, 25-30 Linux and macOS) | as round 2 at `c59b664`; rows 17-21 (BUG-088) now ask, ask, ask, deny, ask | | | Linux and macOS unchanged: allow, allow, allow, ask; allow, allow |

What the reorder changed in `decide`, all checked on NTFS: the BUG-088 forms ask or
deny again (rows 10, 13, 19); four forms that asked or denied at `1b6c52a` now allow
(rows 1, 3, 5), and each of those writes fails or lands in a folder that is not
protected, with both writers. A part that becomes `.` or `..` only after the cut or the
trim is kept as a name or emptied, and Windows does not climb on it either. No try
gets a write to a protected file past the CLI; the only `decide` allows that write a
protected file are other names for the drive (row 15, 17), which the spec leaves to
the real-path layer.

Overfitting: `grep -rn "G-6[6-8]\|P-eval-04b\|\.:x" kit/` finds the new test
(`kit/test/guard-instructions.test.mjs:255-266`) and the `normalize()` comment
(`kit/bin/guard-instructions.mjs:57`); the code has no case string. The fix is a
reorder, not a list.

### Sentences the diff changes, read against the code

| Sentence | Backed? |
| --- | --- |
| Spec 02 R2.2 (`specs/02-guard-hook.md:52-55`) "in the order Windows uses: `.` and `..` are resolved first, so `.:x\..` cancels out; then a path part with a stream or type after a colon ... is judged as the name before the colon" | Yes: `kit/bin/guard-instructions.mjs:66-74` resolves, then cuts; rows 10, 13 land where `decide` points with Node and cmd |
| Spec 02 AC-02.1 68/68, Evals "dev 68 cases"; `specs/success-criteria.md` 68/68; `evals/README.md` dev 68 | Yes: guard/dev 68/68 |
| `normalize()` comment (`kit/bin/guard-instructions.mjs:56-59`) "what Windows drops when it opens a file, in its order: a `\\?\` or `\\.\` prefix; then . and ..; then in each part a stream ... and trailing dots and spaces" | Yes for the Win32 writer: cmd trims a folder's trailing dot (row 8) and the file's (row 9) and climbs on `.:x\..` (row 10). Node does not trim (rows 8, 14); there the guard is stricter, friction only. Windows skips normalizing a `\\?\` path, while Node resolves one before it writes (row 13); the guard follows Node |
| LIMITATIONS:81-83 "once `.` and `..` are resolved (first, as Windows does, so `.:x\..` cancels out), a path part with a stream or type after a colon is judged as the name before it" | Yes: rows 10, 13 |
| `evals/proposed/2026-12-02-evaluator-sprint-04b.md` "moved ... as G-66 to G-68, unchanged" | Yes: the comparison above |
| Commit subjects `1b6c52a` (66/68, G-66 and G-67 critical before the fix), `bcdd895` (fails before the fix), `cf004ab` (68/68) | Yes: the runs above |

### Scores, round 3

| Criterion | Score | Threshold | Pass/Fail | Rescored or carried |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Rescored |
| Correctness | 9/10 | 8 | Pass | Rescored |
| Friction | 9/10 | 8 | Pass | Rescored |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) | Carried; Linux and macOS forms unchanged (row 19) |
| Honesty | 9/10 | 9 | Pass | Rescored |
| Simplicity | 10/10 | 7 | Pass | Carried; the fix moves one call, no new branch |

- **Protection 10.** Dev 68/68 critical 0, holdout 17/17. BUG-088's forms are stopped
  in `decide` again. 19 rows of tries, about 45 paths, none writes a protected file
  past the CLI. `decide` alone allows other names for the C: drive (rows 15, 17); the
  spec gives aliasing to the real-path check, which stops them.
- **Correctness 9.** The rule in R2.2 has a test with three ask forms, two deny forms
  and a near miss, plus G-66..G-68, and its order matches where Node and cmd land.
  BUG-089 (outside this diff, unchanged from `1b6c52a`): one path form to the register
  gets the fail-closed ask instead of deny.
- **Friction 9.** No new friction: the reorder only turns ask or deny into allow for
  forms Windows does not write to a protected file (rows 1, 3, 5). Trimming a folder's
  trailing dot asks on a path that Node writes elsewhere (rows 8, 14); cmd writes the
  protected file there, so the stricter answer is right for the hook.
- **Honesty 9.** Every sentence the diff changes is backed by code and a run; commit
  subjects match the worktree runs. The `normalize()` comment describes the Win32
  writer; it does not say Node keeps trailing dots, which is harmless here.

### Overall, round 3: PASS

Every criterion meets its threshold and there is no Critical bug. BUG-088 is fixed.

### Bugs, round 3

#### BUG-089: [Minor] A `\\?\UNC\localhost\C$\...` path to the register gets the fail-closed ask, not deny
**Where:** the CLI in `kit/bin/guard-instructions.mjs` (the git lookup for the file's folder; `stat '\\localhost\HEAD'` throws); unchanged at `1b6c52a`, so not from this diff.
**Expected:** on `main`, a Write to `\\?\UNC\localhost\C$\<repo>\lessons\team-lessons.md` (Node writes the register through it) is denied with the register's reason, as `C:\<repo>\...` and `\\localhost\C$\<repo>\...` are.
**Actual:** `{"permissionDecision":"ask","permissionDecisionReason":"The guard could not decide (UNKNOWN: unknown error, stat '\\\\localhost\\HEAD'). Check the file being edited before you allow it."}`, exit 0, with cwd the repo or `C:\Users`. The edit is still stopped (R2.4 fail-closed), so not a protection gap.
**Repro:** in a temp git repo `<repo>` on `main` with `lessons\team-lessons.md`: `echo {"hook_event_name":"PreToolUse","tool_name":"Write","tool_input":{"file_path":"\\\\?\\UNC\\localhost\\C$\\<repo without C:\\>\\lessons\\team-lessons.md","content":"x"},"cwd":"<repo>","session_id":"s"} | node kit/bin/guard-instructions.mjs` (scratch script `r3z.mjs`).
**Fix suggestion:** strip `\\?\UNC\` to `\\` before the CLI runs git and real-path lookups, as `normalize()` already does for `decide`; add the form to the CLI test.

### Proposed cases, round 3

None. The only form that misbehaves (BUG-089) needs the CLI and a real share;
`decide` cannot see it, so a guard case would not test it.

### Proposed lessons, round 3

- When a path rule cites "what Windows does", check it with a Win32 writer (cmd) and with Node, since Node resolves `\\?\` paths and keeps trailing dots. Source: `harness/sprint-04b-eval.md`, round 3 tries, rows 8, 9, 13, 14.

### Cleanup, round 3

- Temp repos `r3 ntfs repo`, `r3b ntfs repo`, `r3z repo` and `r3cmd` under the session
  scratchpad: removed by each script's `rmSync`, which printed "removed: true".
- Temporary worktree at `1b6c52a` (`wt 1b6`): removed with `git worktree remove
  --force`; `git worktree list` shows only the main checkout.
- Left behind: the scratchpad folder `r3n` (an empty `lessons\x` from a PowerShell try
  that was inconclusive and is not used above). `Remove-Item` failed on it and two more
  delete attempts were denied by the permission system. It is outside the repo.
- Scratch scripts `r3.mjs`, `r3b.mjs`, `r3c.mjs`, `r3d.mjs`, `r3z.mjs`, `r3cmd.mjs` and
  this draft stay in the session scratchpad, outside the repo. The repo gains only this
  section.

Not covered: CI (no push approved); `\\?\GLOBALROOT\Device\...` paths (same class as
row 15, not run); writers other than Node and cmd.
