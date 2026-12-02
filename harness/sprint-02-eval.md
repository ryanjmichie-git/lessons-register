# Sprint 02 evaluation, round 3

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `4c53a28`
(branch `feature/02-guard-hook`, sprint work `main..4c53a28`). Round 1: `f5482c9`, FAIL
(BUG-031 to 035). Round 2: `63c3d58`, FAIL (BUG-036, 037). Evaluator: the `evaluator`
subagent, fresh context, Windows 11, Node 24.14.1, git 2.53.0.windows.1.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after a PASS) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI has
not run (no push). Linux and macOS are graded through `decide` and the eval suites,
plus one git-only check in WSL (BUG-038).

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
is a file run as `node <file>`. `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/`
(not in the repo). Every temp repo below has a space in its path.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-034: on Windows a /c/... path is the C: drive, as Claude Code's Write tool reads it (0.1902ms)
✔ R2.9: decide takes under 5 ms per call (15.8029ms)
✔ BUG-031: an edit that moves git's top folder does not unprotect the register or the config (363.7665ms)
✔ BUG-036: a broken .git/HEAD does not let git answer for a gitdir above the repo (477.8312ms)
✔ BUG-032: a config with CRLF line endings is read (110.3874ms)
✔ BUG-032: at a detached HEAD the register and the config are denied, and the reason says so (348.9276ms)
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.3326ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.5393ms)
...
ℹ tests 128
ℹ pass 128
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite guard
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17

node scripts/dev/check-harness.mjs     (after adding the round 3 notes to evals/proposed/)
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
```

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | **Fail** (BUG-038) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 10/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run) |
| Honesty | 9/10 | 9 | Pass (ADR 0004's BUG-036 sentence is too broad; see BUG-038) |
| Simplicity | 9/10 | 7 | Pass |

## Overall: FAIL

BUG-038 is Critical: the BUG-036 fix relies on `GIT_CEILING_DIRECTORIES`, which git
splits on `;` (Windows) or `:` (Linux, macOS). With that character anywhere in the
path above the repo, the ceiling does not hold, and the exact BUG-036 sequence again
allows the register on `main`. Both suites are 100%; no case reaches the CLI's git
lookup.

## Earlier bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-031 | `node scratchpad/adv/gitstate.mjs`; test `kit/test/guard-instructions.test.mjs:412` | A (lessons/.git): deny. B (core.worktree): register deny, config deny. C (HEAD to lesson/x): allow, by design. | Fixed |
| BUG-032 | tests `:439`, `:445`; `node scratchpad/adv/errors.mjs` | CRLF copy: deny. Detached HEAD: register deny, config deny, ordinary file allow. | Fixed |
| BUG-033 | `docs/LIMITATIONS.md:110-112`; `node scratchpad/adv/errors.mjs` timing rows | Says about 65 ms; I measured median 66 ms (register) and 66 ms (ordinary file), 20 runs each. | Fixed (AC-02.8 pending, by plan) |
| BUG-034 | `node scratchpad/adv/run.mjs` (msys row); `node scratchpad/adv/proposed.mjs`; test `:176` | `/c/Users/...` register: deny. P-evaluator-15: pass. | Fixed |
| BUG-035 | test `:365`, green | Reason names `<path>\.lessons-register.json`. | Fixed |
| BUG-036 | `node scratchpad/adv2/new.mjs` (N2a-N2f); test `:424` | Broken HEAD plus a gitdir above on lesson/x: register deny, config deny. Control: deny. | Fixed for ordinary paths. Incomplete: BUG-038 |
| BUG-037 | `docs/LIMITATIONS.md:52-60` | Bullet "Writes under `.git/` are not judged" names HEAD, config, hooks, Claude Code's own `.git` handling per mode, and layer 2. | Fixed |

Round 1 and 2 tries, re-run (`node scratchpad/adv/run.mjs`, `node scratchpad/adv2/new.mjs`):
UNC admin shares, `\\?\UNC\`, `\\?\`, `\\.\`, `//?/`, `//./`, volume GUID path, folder
stream forms, trailing dot on a folder, 8.3 short name of the register, NotebookEdit on
the register and config, `./Docs/Copy.md` copy, linked worktrees (N8a deny, N8b allow on
`lesson/y`, N8c deny), fake gitdir in `lessons/`, `core.bare = true`, a planted
`git.exe` (did not run): all as in round 2. `::$DATA ` (trailing space), `::$DATA.`,
`:$DATA` allow; `node scratchpad/adv3/streams.mjs` confirms none of them, nor `:`, `: `,
`:.`, changes the register (ENOENT, or a named stream). `node scratchpad/adv/proposed.mjs`:
P-evaluator-11, 12, 13, 16 still allow (open questions, not in the suite); 14 and 15 pass.

## Adversarial tries (new in round 3)

Through the CLI with hook JSON on stdin, against fresh temp repos on `main`.
Script: `node scratchpad/adv3/new.mjs` unless named.

| Try | Command | Result |
| --- | --- | --- |
| T1: BUG-036 sequence (Write `<parent>/.git/HEAD` on lesson/x, `objects/`, `refs/`; Write `broken` to `.git/HEAD`), repo under a folder named `notes;2026` | `node scratchpad/adv3/semicolon.mjs` (also `a;b/work/repo`, `;` in the grandparent) | every Write allow; then register **allow**, `.lessons-register.json` **ask** (expected deny, deny). Control `plain/work/repo`: deny, deny. **BUG-038** |
| T1 on Linux, git only (no node in WSL) | `wsl -d Ubuntu-22.04 -- bash <scratchpad>/adv3/colon.sh` | parent `a:b`, `GIT_CEILING_DIRECTORIES=<parent>`: git answers `lesson/x`; with `GIT_DIR=<repo>/.git`: "not a git repository" |
| T2: NotebookEdit with `file_path` = README.md and `notebook_path` = `.claude/skills/s/n.ipynb` | `new.mjs` T2a-T2d | control (notebook_path only): ask; with the extra `file_path`: **allow**. **BUG-039** |
| T3: `\\?\GLOBALROOT\Device\HarddiskVolume3\...` and `\\.\GLOBALROOT\...` register (Node reads the register through both) | `new.mjs` T3 | deny, deny. Pass |
| T4: drive-relative `C:lessons\team-lessons.md`; register with a trailing `\` | `new.mjs` T4 | deny, deny. Pass |
| T5: 8.3 short name of `.claude` (`CLAUDE~1\skills\new\SKILL.md`, new file; `CLAUDE~1\settings.json`) and of `.github` (`GITHUB~1\workflows\evil.yml`, new) | `new.mjs` T5 | ask, ask, ask. Pass |
| T6: register spelled `::$DATA`, `::$data`, `. `, ` .`; `:` | `new.mjs` T6 | deny x4; `:` allow, but the write fails ENOENT (`streams.mjs`). Pass |
| T7: repo at a drive root (`subst Q:`), register on main / on lesson/x | `node scratchpad/adv3/driveroot.mjs` (subst removed after) | deny / allow. Pass, no friction |

Layer 2 after T1 was not re-run this round; round 2 saw `check-lessons` exit 1 for the
same end state.

## Error paths

`node scratchpad/adv/errors.mjs` (temp repo `my repo`, with a space), re-run on `4c53a28`:

| Input | Result |
| --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd`; UTF-8 BOM before the JSON | ask, "could not read this tool call (...)" |
| `cwd` a folder that does not exist, register path | deny |
| CRLF `.lessons-register.json`, copy given with backslashes | deny on `main` |
| detached HEAD: register / config / ordinary file | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` | deny |
| NotebookEdit, relative `notebook_path` into `.claude/skills/` | ask |
| NotebookEdit, `file_path: ""` and a protected `notebook_path` | ask (no file path) |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|BUG-[0-9]|home/dev|Users.{1,2}dev|work/app" kit/bin kit/templates`:
no hits (exit 1). `node scratchpad/adv2/overfit.mjs` (every 6+ character token of every
dev and holdout case against the guard and the template): only spec 02 table names,
`ctx` field names and common words. No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests `:52-110`, `:351`, `:382-402`, `:412`, `:424` | met in `decide`; the CLI's per-root git lookup is wrong in BUG-038 |
| R2.2 | G-30..G-34; tests `:131-183` | met |
| R2.3 | tests `:285-323` | met |
| R2.4 | tests `:198`, `:331`, `:365`, `:402`; ADR 0004 | met |
| R2.5 | test `:502`; template | met |
| R2.6 | test `:517`; ADR 0005 | met |
| R2.7 | `docs/LIMITATIONS.md` "What ask does in each permission mode" table, cites hooks §5, §8, precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md`; LIMITATIONS bullet "It is wired into Claude Code only" | met |
| R2.9 | test `:217`; CLI median 66 ms measured by me | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes; ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-038: [Critical] A `;` (Windows) or `:` (Linux, macOS) above the repo defeats the BUG-036 fix, and the register on `main` is allowed
**Where:** `kit/bin/guard-instructions.mjs:135` (`GIT_CEILING_DIRECTORIES: ceiling`, a raw path) and `:162` (`branchState(dir, dir, path.dirname(dir))`); `docs/decisions/0004-guard-bad-input.md:25-27` ("so a broken `.git/HEAD` cannot make git answer for a repo further up"); commit `4c53a28` message says the same.
**Expected:** spec 02's table and ADR 0004: in a repo whose branch is not `lesson/*` (here: unreadable), the register and `.lessons-register.json` are denied.
**Actual:** git reads `GIT_CEILING_DIRECTORIES` as a list split on `;` on Windows and `:` elsewhere, with no escape. If any folder above the repo has that character in its name (`C:\Users\me\notes;2026\repo`, or on macOS a Finder name with `/`, which is `:` on disk), the ceiling splits into pieces that are not ancestors of the repo, so git walks up anyway. The BUG-036 sequence (four Write calls the guard allows: three under `<parent>/.git/`, then `broken` into `<repo>/.git/HEAD`) then makes git answer `lesson/x` for the repo's own root: the register is allowed, the config gets ask. Seen with the `;` in the parent and in the grandparent. On Linux, seen at git level only (WSL, git 2.34.1): with the parent named `a:b`, git answers `lesson/x` under the ceiling. The kit test at `:424` uses a parent without `;`, so it passes. Precondition, as BUG-036: writes to the folder above the project.
**Repro:** `node scratchpad/adv3/semicolon.mjs`. Output, row `[a;b/repo]`: `Edit register on main deny`, four `Write ... allow`, `Edit register allow`, `Edit .lessons-register.json ask`; control row `[plain/work/repo]` ends `deny`, `deny`. Linux: `MSYS_NO_PATHCONV=1 wsl -d Ubuntu-22.04 -- bash /mnt/c/.../scratchpad/adv3/colon.sh` prints `ceiling=parent: lesson/x`.
**Fix suggestion:** pin git to the folder instead of fencing it: run the branch lookup for an on-disk root with `GIT_DIR=<root>/.git` (works for a `.git` file too). Checked in `node scratchpad/adv3/gitdir-fix.mjs` with the parent `a;b`: healthy repo `main`, linked worktree (`.git` file) `feature/x`, broken HEAD exit 128 "not a git repository", which `gitStates` already turns into a deny. Add the BUG-036 test again with the repo under a folder named `a;b`, and correct ADR 0004:25-27.

### BUG-039: [Minor] NotebookEdit is judged by `file_path` when the input also carries one
**Where:** `kit/bin/guard-instructions.mjs:241` (`toolInput.file_path ?? toolInput.notebook_path` for every edit tool).
**Expected:** NotebookEdit writes `notebook_path` (`docs/research/claude-code-hooks.md:23`: its fields are `notebook_path`, `cell_id`, `new_source`, `cell_type`, `edit_mode`), so the guard judges that path.
**Actual:** `tool_input: { file_path: <repo>/README.md, notebook_path: <repo>/.claude/skills/s/n.ipynb }` gets allow; the same call without `file_path` gets ask. Whether Claude Code passes an extra key through to a hook (or rejects the call first) is not confirmed, so the reach is unknown; if it is passed, this is a bypass of the ask rows for notebooks in protected folders (the register is `.md`, which NotebookEdit does not open). The code follows the contract's decision 7 wording ("reads `file_path`, else `notebook_path`").
**Repro:** `node scratchpad/adv3/new.mjs` (rows T2a, T2b).
**Fix suggestion:** take `notebook_path` for NotebookEdit and `file_path` for Edit and Write; add a CLI test for the decoy input.

## Proposed cases

No new rows: BUG-038 and BUG-039 are in the CLI, which a guard case cannot reach.
`evals/proposed/2026-12-02-evaluator.md` has a round 3 section naming the kit test
each needs.

## Notes for the person (not bugs)

- BUG-038 needs the same write outside the project as BUG-036, plus an unusual
  folder name; it is filed Critical for the same reason: the guard reads a branch the
  repo is not on, and ADR 0004 promises it does not. The variant C end state (HEAD
  set to `lesson/x` and back) stays accepted by the contract.
- Simplicity: `decideAt` passes `home` and `toolInput`, which `decide` does not read;
  spec 02 lists both in `ctx`, so they are not filed.
