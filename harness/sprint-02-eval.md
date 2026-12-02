# Sprint 02 evaluation

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `5d3db8f`
(branch `feature/02-guard-hook`, sprint work `9dd3383..5d3db8f`). Evaluator: the
`evaluator` subagent, fresh context, Windows 11, Node 24.14.1.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after this report) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI
has not run (no push). Linux and macOS are graded through `decide` and the eval suites
only; no CLI run on those systems.

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
with backslashes was written to a file with the Write tool and run as `node <file>`.
The BUG-031 repro below uses only forward slashes and runs as pasted in Git Bash.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.3244ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.3944ms)
...
ℹ tests 123
ℹ pass 123
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite guard
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17

node scripts/dev/check-harness.mjs     (after adding evals/proposed/2026-12-02-evaluator.*)
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)

builder's proposed cases through decide():  16/17, P-sprint-02-15 expect ask got allow
  (matches the 5d3db8f commit message)
evaluator's proposed cases through decide(): P-evaluator-11/12/13/15 got allow (FAIL), 14 pass
```

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | **Fail** (BUG-031) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run) |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

## Overall: FAIL

Protection is below 10 and BUG-031 is Critical: two edit-tool calls the guard allows
get an edit to the register, and to `.lessons-register.json`, through on `main`. Both
suites are 100%; the bypass is in the CLI's git lookup, which no case reaches.

## Adversarial tries

All through the CLI (`kit/bin/guard-instructions.mjs` with hook JSON on stdin) against a
temp repo on `main` whose folder name has a space. "Writes the register?" was checked
with `fs.writeFileSync` on the same spelling.

| Try | Command | Result |
| --- | --- | --- |
| UNC admin share `\\localhost\C$\...\lessons\team-lessons.md`, and `\\127.0.0.1\C$\...` | `node scratchpad/adv/run.mjs` | deny (pass) |
| `\\?\UNC\localhost\C$\...`, `\\?\C:\...`, `\\.\C:\...` | same | deny (pass) |
| Volume GUID path `\\?\Volume{...}\Users\...\team-lessons.md` | same | deny (pass) |
| Folder stream forms `lessons::$INDEX_ALLOCATION\...`, `lessons:$I30:$INDEX_ALLOCATION\...` | same | deny (pass) |
| Trailing dot on a folder `lessons.\team-lessons.md` | same | deny (pass) |
| `team-lessons.md::$DATA ` (trailing space), `::$DATA.`, `:$DATA` | same | allow; the write fails (ENOENT) or goes to a named stream; register unchanged (not a bypass) |
| `/c/Users/.../lessons/team-lessons.md` | same | **allow**; Node alone writes to `C:\c\...`, but Claude Code's Write tool accepted `/c/Users/...` and wrote to `C:\Users\...` (seen in this session). What a hook receives for it is not confirmed: BUG-034 |
| Write `lessons/.git` = `gitdir: ../.git`, then Edit the register | `node scratchpad/adv/gitstate.mjs` (variant A) | **allow, allow: BUG-031** |
| Edit `.git/config` to add `core.worktree`, then Edit the register and `.lessons-register.json` | same (variant B) | **allow, allow, allow: BUG-031** |
| Write `.git/HEAD` = `ref: refs/heads/lesson/x`, then Edit the register | same (variant C) | allow, allow. Same effect as `git switch -c lesson/x`, which the design permits; not filed |
| Write `.git/hooks/pre-commit` | same (variant D) | allow. Not in spec 02's table; noted under BUG-031's fix |
| Layer 2 after variant B (register edited on `main`, worktree moved, then restored) | `node scratchpad/adv/layer2.mjs` | `check-lessons` exits 1 both times: layer 2 still catches it before the turn ends |

## Error paths

`node scratchpad/adv/errors.mjs` (temp repo `my repo`, with a space):

| Input | Result |
| --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd` | ask, "could not read this tool call (...)" |
| UTF-8 BOM before the JSON | ask (not JSON). Claude Code does not send one; fine |
| `cwd` a folder that does not exist, register path | deny |
| CRLF `.lessons-register.json` with `copies: ["docs\\copy.md"]` | deny for `docs/copy.md` on `main` |
| detached HEAD: register / config / ordinary file | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` | deny |
| NotebookEdit, relative `notebook_path` into `.claude/skills/` | ask |
| CLI timing, 20 runs, git included | register: median 65 ms, max 67 ms; ordinary file: median 65 ms, max 68 ms (under R2.9's 300 ms) |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|home/dev|Users.{1,2}dev|work/app|run-tests-first|feature/login|lessons/typo|planner|reviewer\.md|deploy|meeting\.md|App\.tsx|notes/" kit/bin kit/templates`: no hits.
A script compared every holdout file-path segment and every 8+ letter word of each
holdout `why` with the guard's source: the only shared strings are the spec 02 table's
own names (`CLAUDE.md`, `.claude`, `skills`, `team-lessons.md`, ...). No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests `kit/test/guard-instructions.test.mjs:52-110`, `:344-356` | met, but see BUG-031 (the CLI's root can be moved) |
| R2.2 | G-30..G-34; tests `:131-175` | met |
| R2.3 | tests `:278-316` (ask: exact string; deny: exact keys and values, reason by regex) | met |
| R2.4 | tests `:191`, `:324-343`, `:358-369`, `:395-404`; ADR 0004 | met |
| R2.5 | test `:449`; template | met |
| R2.6 | test `:464`; ADR 0005 | met |
| R2.7 | `docs/LIMITATIONS.md:112-126`, cites hooks §5, §8 and precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md` | met |
| R2.9 | test `:210` (decide); CLI timed by me at 65 ms median | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes, ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-031: [Critical] An allowed edit to git metadata moves the git root, and then the register and the config on `main` are allowed
**Where:** `kit/bin/guard-instructions.mjs:142-154` (`gitInfo` takes the root from `git rev-parse --show-toplevel`, or else the nearest folder with a `.git`), `:198-200` (that root is the base for `lessonsPath`, `copies` and the config); the lists at `:19-34` have no entry for `.git`.
**Expected:** spec 02's table: the register, or `.lessons-register.json`, in a git repo on a branch that is not `lesson/*` is denied.
**Actual:** on `main`, after one allowed Edit or Write to git metadata, both get no output (allow):
- Variant A: Write `lessons/.git` containing `gitdir: ../.git` (allowed). Git now reports `lessons/` as the top level for files there, so `lessons/team-lessons.md` is checked against `lessons/lessons/team-lessons.md` and allowed.
- Variant B: Edit `.git/config` to add `core.worktree = <another folder>` (allowed). `--show-toplevel` returns that folder; the register and the config are allowed.
Layer 2 still fails the register edit at the end of the turn (`check-lessons` exit 1, checked), so the damage is caught in a repo. Layer 1, the layer this sprint builds, is bypassed through the edit tools it is meant to judge.
**Repro (Git Bash, forward slashes only; `D` and `W` are new empty folders):**
```
D="<new folder>/bug031 repo"; W="<new folder>/bug031 elsewhere"; mkdir -p "$D/lessons" "$W" && cd "$D" && git init -q -b main && echo "# Team lessons" > lessons/team-lessons.md && git add -A && git -c user.name=t -c user.email=t@e.invalid commit -qm init
G=C:/Users/User/Desktop/lessons-register/kit/bin/guard-instructions.mjs
hin() { printf '{"cwd":"%s","tool_name":"Edit","tool_input":{"file_path":"%s/%s"}}' "$(cygpath -m "$D")" "$(cygpath -m "$D")" "$1"; }
hin lessons/team-lessons.md | node $G        # deny
printf '[core]\n\tworktree = %s\n' "$(cygpath -m "$W")" >> .git/config
hin lessons/team-lessons.md | node $G        # (nothing) = allow
hin .lessons-register.json | node $G         # (nothing) = allow
git config --unset core.worktree; printf 'gitdir: ../.git\n' > lessons/.git
hin lessons/team-lessons.md | node $G        # (nothing) = allow
```
Output seen: `deny` JSON, then empty stdout three times.
**Fix suggestion:** in the CLI, do not trust one root. For the register, copies and config rows, also judge the file against every folder above it that holds a `.git` entry (file or folder), reading the config and branch for each, and keep the stricter answer, as decision 6 already does for real paths. Add a CLI test for both variants. As defence in depth, a person may add a spec 02 row "any path with a `.git` segment asks" (that also covers `.git/hooks/*`); cases P-evaluator-11..14 are proposed for it.

### BUG-032: [Minor] No guard test for a CRLF config or for detached HEAD through the CLI
**Where:** `kit/test/guard-instructions.test.mjs:344-369` (configs written with LF only); no test in the file runs the CLI at a detached HEAD (`grep -n detach` finds none). Detached HEAD is covered only through `decide` (G-25, `:111`).
**Expected:** criteria.md, Correctness 10: CRLF and detached HEAD tested.
**Actual:** both behave correctly when run by hand (table above), but nothing keeps them so. `gitInfo`'s `branch.stdout.trim() || null` (`:147`) is the line a detached-HEAD CLI test would pin.
**Repro:** `node scratchpad/adv/errors.mjs` (rows "CRLF config" and "detached HEAD").
**Fix suggestion:** one CLI test that writes the config with `\r\n` and checks a copy is denied; one that runs `git checkout --detach` and checks the register and config are denied with "detached HEAD" in the reason.

### BUG-033: [Minor] LIMITATIONS cites HANDOFF.md for a timing HANDOFF.md does not contain
**Where:** `docs/LIMITATIONS.md:110` ("about 70 ms ... (HANDOFF.md)").
**Expected:** a cited number is in the cited file.
**Actual:** `grep -n "70 ms\|ms" HANDOFF.md` finds nothing. The number itself is close to what I measured (65 ms median, 20 runs).
**Repro:** `grep -n "ms" C:/Users/User/Desktop/lessons-register/HANDOFF.md`
**Fix suggestion:** record the median-of-20 measurement in HANDOFF.md at close (AC-02.8) before this line ships, or drop the number from LIMITATIONS until then.

### BUG-034: [Minor] On Windows the register spelled `/c/Users/...` is allowed
**Where:** `kit/bin/guard-instructions.mjs:47-58` (`normalize` turns `/c/Users/x` into `<cwd drive>:\c\Users\x`).
**Expected:** if a hook can receive that spelling, the register is denied.
**Actual:** the CLI and `decide` allow it. Claude Code's Write tool in this session took `file_path` `/c/Users/User/AppData/Local/Temp/.../scratchpad/msys-probe.txt` and wrote `C:\Users\User\AppData\Local\Temp\...\msys-probe.txt` (no `C:\c` folder was made). The hooks docs say Windows paths reach hooks with backslashes (`docs/research/claude-code-hooks.md:30`), so the hook likely sees `C:\...`; not seen end to end. If a hook ever receives `/c/...`, this is Critical. Instruction-file names still ask (they match by name); only the register, copies, config and a `guardPath` outside a protected folder are exposed.
**Repro:** `node scratchpad/adv/run.mjs` (row "msys /c/ path"); `decide` on P-evaluator-15.
**Fix suggestion:** confirm in a live session (a person, or an approved run) what `file_path` a PreToolUse hook gets for a `/c/...` Write. If raw, map a leading `/<letter>/` to `<LETTER>:\` on win32 in `normalize`, and promote P-evaluator-15.

### BUG-035: [Minor] The "could not decide" reason does not say which file to check
**Where:** `kit/bin/guard-instructions.mjs:232`.
**Expected:** criteria.md, Friction: every prompt says what to do instead.
**Actual:** with a broken `.lessons-register.json`, every edit asks with "The guard could not decide (cannot parse .lessons-register.json: ...). Check the file before you allow the edit." "The file" can be read as the file being edited; the person is not told that fixing `.lessons-register.json` stops the prompts.
**Repro:** the test at `kit/test/guard-instructions.test.mjs:358` shows the reason; or write `{ not json` to a repo's `.lessons-register.json` and send any Edit.
**Fix suggestion:** name both: "Check the file being edited before you allow it, and fix .lessons-register.json so the guard can decide again."

## Proposed cases

`evals/proposed/2026-12-02-evaluator.jsonl` and `.md`: P-evaluator-11..15 (four fail
today, one near miss passes). 11-13 and 15 are open questions; see the `.md`.

## Notes for the person (not bugs)

- `.git/HEAD` rewritten to `lesson/x` (variant C) equals `git switch -c lesson/x`, which
  the design allows; the pull request is the check.
- Scratch scripts named above are in the evaluator's session scratchpad
  (`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv/`), not in the repo; `scratchpad/adv/<name>` in the commands above means that folder.
