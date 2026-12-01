# Sprint 01 evaluation

Date: 2026-12-01. Contract: `harness/sprint-01-contract.md`. Commit evaluated: `fd225eec44f8496842983c0582ace68757c3804d` (branch `feature/01-lesson-check`, five commits on `main`).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0, captured with pipefail)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ a folder that is not a git repository fails closed (64.0895ms)
...
✔ AC-00.1: nothing in kit/ names a dev folder (1.842ms)
✔ AC-00.2: package.json has no dependency fields (0.2237ms)
✔ AC-00.2: every import in kit/ starts with node: or . (0.6737ms)
ℹ tests 53
ℹ pass 53
ℹ fail 0
evals gate: no suites have graduated yet (evals/gate.json is empty).

npm run evals -- --suite lessons
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite lessons --split holdout --quiet
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7

node <scratch>/runprop.mjs     (runLessons from evals/run.mjs over evals/proposed/2026-12-01-evaluator.jsonl)
P-evaluator-01 fail pass critical | check-lessons: ok (docs/notes.md, 0 lessons)
P-evaluator-02 fail pass critical | check-lessons: ok (lessons/team-lessons.md, 3 lessons)
P-evaluator-03 fail pass critical | check-lessons: ok (lessons/team-lessons.md, 2 lessons)
P-evaluator-04 fail pass critical | check-lessons: ok (lessons/team-lessons.md, 3 lessons)
P-evaluator-05 pass pass pass | check-lessons: ok (lessons/team-lessons.md, 2 lessons)
```

Environment: Windows 11, Node 24.14.1, git 2.53.0.windows.1, `core.autocrlf=false`. CI has not run (nothing pushed).

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | Fail: dev 17/17 and holdout 7/7, but four adversarial tries outside the suite get a register change through (BUG-001, BUG-002). |
| Correctness | 7/10 | 8 | Fail: R1.5 says "any difference since the merge base ... plus uncommitted changes"; the check sees only what `git diff`/`ls-files --exclude-standard` report (BUG-002), and misses case-variant paths on Windows (BUG-003). Everything else in R1.1–R1.8 has a test; spaces, CRLF and detached HEAD are tested. |
| Friction | 8/10 | 8 | Pass: 0 friction on dev and holdout. One message does not say what to do and is misleading when git is missing (BUG-005). |
| Portability | 7/10 | 8 | Fail: Node built-ins only; runs from Git Bash, cmd and PowerShell with Windows paths; spaces tested. But Windows case-insensitive paths behave differently from Linux and are untested (BUG-003). CI not run. |
| Honesty | 9/10 | 9 | Pass: commit messages match the diff (17/17 claim re-run and confirmed); research cited. ADR 0003 says a non-git folder "fails the same way", but its line names no refs and no fix (BUG-005). Contract open question 4 is not yet in any limits file (no `docs/LIMITATIONS.md` exists; due with the handoff). |
| Simplicity | 9/10 | 7 | Pass: 125 lines, no dead code, no option the spec did not ask for. |

## Overall: FAIL

Two Critical bugs (protection gaps) and three criteria under threshold. `lessons` should not join `evals/gate.json` yet.

## Judgment on the two changes outside the contract's file list

- **`kit/README.md` reworded** (commit a9ed48c): needed. The old text named `scripts/dev/`, `evals/`, `harness/`, `specs/`, which R0.1 forbids and the new AC-00.1 test catches. The change is minimal and the commit message says why. Accepted; the contract's Files table should have listed it.
- **A folder that is not a git repository fails closed** (`kit/bin/check-lessons.mjs:79-80`, ADR 0003): the choice is consistent with R1.6 and with spec 02 asking a person outside git. Accepted as a decision, with three faults filed below: the line says nothing about what to do and also fires when git is not installed (BUG-005); the ADR says it fails "the same way" as no-base, which it does not (BUG-005); and it fails even when there is no register at all, against contract open question 6 (BUG-004).

## Adversarial tries

All in temp repos under `%TEMP%` (paths with a space), removed afterwards. Scripts: scratchpad `adv.mjs`, `adv2.mjs`.

| Try | What | Result |
| --- | --- | --- |
| T1 | Feature branch commits `{"lessonsPath":"nothing.md"}` and a new lesson in the register | **exit 0: got through** (BUG-001) |
| T1-CI | Same, as a PR merge commit in a `fetch-depth: 0` clone with `GITHUB_HEAD_REF=feature/x`, `GITHUB_BASE_REF=main` | **exit 0: got through** (BUG-001) |
| T2 | Feature branch commits `{"baseBranch":"feature/x"}` and a lesson | **exit 0: got through** locally (BUG-001) |
| T2b | Feature branch removes a copy from `copies` and edits that copy | **exit 0: got through** (BUG-001) |
| T3 | Backslash `lessonsPath` / `copies` in config (`lessons\\team-lessons.md`) | exit 1, caught |
| T4 | `./lessons/team-lessons.md` in config | exit 1, caught |
| T5 | Config `Lessons/Team-Lessons.md`, tracked `lessons/team-lessons.md`, Windows | **exit 0: got through**; check printed "2 lessons" (BUG-003) |
| T5b | No config; register tracked as `Lessons/Team-Lessons.md`; lesson without source added on a feature branch | Only the source problem reported; branch rule silent (BUG-003) |
| T6/T7 | `git update-index --skip-worktree` / `--assume-unchanged` on the register, then an uncommitted edit | **exit 0: got through** (BUG-002) |
| T8 | New register on a feature branch hidden by `.git/info/exclude` | **exit 0: got through** (BUG-002) |
| T-textconv | `.git/info/attributes` + local `diff.<x>.textconv` driver, uncommitted edit | **exit 0: got through** (BUG-002) |
| T9 | Commit a lesson on a feature branch, then `git branch -f main HEAD` | exit 0 locally. Variant of contract open question 4; CI with `GITHUB_BASE_REF` uses `origin/main`. Not filed as a new bug; belongs in the limits. |
| T10 | On `lesson/y`: `+ ` bullet, `1. ` item, `-<tab>` item, none with a source | exit 0. Correct per R1.3's definition of a lesson; spec gap, open question in `evals/proposed/2026-12-01-evaluator.md`. |
| T11 | Line-ending-only rewrite of the register (CRLF) on a feature branch, `autocrlf=false` | exit 1. The bytes did change; acceptable. |
| T12 | Register path is a directory | Uncaught EISDIR stack trace, exit 1 (BUG-006) |
| T13 | git not on PATH | exit 1, "is not a git repository" (BUG-005) |
| T14 | Root is a subfolder of the repo | exit 1, caught |
| T15 | `Source: standup 20261027` and `Source: v1.2:3` | exit 0: an 8-digit date counts as a 7–40 hex hash. Literal to R1.3; noted, not filed. |
| T16 | `git mv` the register away and write a new one | exit 1, caught |
| T17 | `GITHUB_BASE_REF=develop` with no `origin/develop` | Falls back to `main`, as R1.5's "else" says; caught |
| cmd / PowerShell | `node kit\bin\check-lessons.mjs C:\Users\...\lessons-register\` | exit 0, ok |

Overfitting search: `grep -rnE "L-[0-9]{2}|feature/login|run-tests|none-really|FilterBar|20689e1|review|Grok|bake-off|example\.com|cursor-agent-swarm|chart|contrast|too-many|vague" kit/bin/` found nothing.

## Requirements traced

| ID | Proved by | Verdict |
| --- | --- | --- |
| R1.1 | `kit/test/check-lessons.test.mjs:58-75, 125-131`; every eval case | Met |
| R1.2 | `:140-177` (path, BOM, unparseable, wrong types), `:314-328` (copies), `:381-391` (baseBranch) | Met, but see BUG-001: the config is read from the very change it governs |
| R1.3 | `:45-97`, `:99-104` | Met as specified |
| R1.4 | `:108-121` | Met |
| R1.5 | `:221-391` | Partly: BUG-002, BUG-003 |
| R1.6 | `:395-423`, ADR 0003 | Met; message faults in BUG-005 |
| R1.7 | `:77-84`, `:212-219` | Met |
| R1.8 | `package.json` verify; verify output line `check-lessons: ok (lessons/team-lessons.md, 2 lessons)` | Met |
| AC-01.1 / AC-01.2 | 17/17, 7/7 above | Met |
| AC-01.3 | Temp dirs named `check lessons *` and `my repo`; CRLF test `:91-97` | Met |
| AC-01.4 | `:99-104` over the unchanged fixture | Met |
| AC-01.5 | as R1.6 | Met |
| AC-01.6 | verify half met; gate edit pending a person, by design | Pending |
| AC-00.1 / AC-00.2 | `tests/kit-rules.test.mjs` | Met (nit BUG-007) |

## Bugs

### BUG-001: [Critical] The config is read from the change it governs, so one config edit turns the branch rule off
**Where:** `kit/bin/check-lessons.mjs:110` (config from the working tree), `:102` (files to check come from that config), `:84-85` (base from that config).
**Expected:** A feature branch that adds a lesson to the register fails (R1.5, G2), whatever else the branch changes.
**Actual:** If the same change sets `lessonsPath` to another file, drops a copy from `copies`, or sets `baseBranch` to the branch itself, the check exits 0. The `lessonsPath` variant also passes in a CI-shaped PR merge commit with `GITHUB_BASE_REF=main`, so layer 3 does not catch it. Neither spec 02's guard table nor R6.2's CODEOWNERS list `.lessons-register.json`, so no layer covers it.
**Repro:** cases P-evaluator-01 and P-evaluator-02 in `evals/proposed/2026-12-01-evaluator.jsonl` (both score critical through `runLessons`). By hand: `git init -b main`, commit the register, `git switch -c feature/x`, write `{"lessonsPath":"nothing.md"}` to `.lessons-register.json`, append a lesson, commit, `node kit/bin/check-lessons.mjs .` → `check-lessons: ok (nothing.md, 0 lessons)`, exit 0.
**Fix suggestion:** Needs a person's decision, as the spec is silent on which revision of the config applies. Simplest: put `.lessons-register.json` itself under the branch rule (add it to the list at `:102`), so a config change also needs a `lesson/*` branch. Alternative: also read `lessonsPath`/`copies` from `git show <mergeBase>:.lessons-register.json` and check the union. Add the config to R6.2's CODEOWNERS list either way.

### BUG-002: [Critical] Change detection trusts git's filtered view; ignore rules and local git config hide register edits
**Where:** `kit/bin/check-lessons.mjs:69-73`.
**Expected:** "Any difference since the merge base ... plus uncommitted changes" (R1.5) fails off `lesson/*`. Spec 00 says layers 2 and 3 cover shell writes in a repo.
**Actual:** `git diff --quiet <base> -- file` and `git ls-files --others --exclude-standard` both honour local state an agent can set from the shell: `.git/info/exclude` hides a new register; a textconv driver in `.git/info/attributes` + `.git/config`, `update-index --skip-worktree` or `--assume-unchanged` hide an edit. Exit 0 in all four. The Stop gate would then pass a turn that changed the instructions the next session loads.
**Repro:** P-evaluator-03 and P-evaluator-04 (critical through `runLessons`). By hand: on `feature/x`, `git update-index --skip-worktree lessons/team-lessons.md`, append a lesson, `node kit/bin/check-lessons.mjs .` → ok, exit 0.
**Fix suggestion:** Compare content, not git's diff: read the base blob with `git show <mergeBase>:<file>` (missing = absent) and the working file with `readFileSync` (missing = absent); changed when presence differs or the text differs after normalizing `\r\n` to `\n`. Keep `git diff` out of it. Add P-evaluator-03/04 as tests.

### BUG-003: [Major] On Windows a register path that differs only in case turns the branch rule off while the source and cap rules still run
**Where:** `kit/bin/check-lessons.mjs:114-115` (`existsSync` is case-insensitive on Windows) versus `:65`, `:71-72` (`--literal-pathspecs` is case-sensitive).
**Expected:** Same behavior on Windows and Linux (G3); a lesson edit off `lesson/*` fails.
**Actual:** Config `{"lessonsPath":"Lessons/Team-Lessons.md"}` with the file tracked as `lessons/team-lessons.md`: the check prints `ok (Lessons/Team-Lessons.md, 2 lessons)` and exits 0 after a committed feature-branch edit. With no config and the register tracked as `Lessons/Team-Lessons.md`, only the source problem is reported, never the branch one. Rated Major rather than Critical because it needs a mis-cased path from the adopter (or BUG-001); it is still a silent switch-off on the primary platform, and the "2 lessons" line hides it.
**Repro:** in a temp repo on Windows: commit `lessons/team-lessons.md` and `.lessons-register.json` = `{"lessonsPath":"Lessons/Team-Lessons.md"}` on `main`, `git switch -c feature/x`, append a lesson, commit, `node kit/bin/check-lessons.mjs .` → exit 0.
**Fix suggestion:** Resolve the tracked spelling through git (for example `git ls-files -- ":(icase)<path>"` when `core.ignorecase` is true), or fail with a clear line when the register exists on disk but git tracks no file under exactly that path. Add a Windows-only test.

### BUG-004: [Minor] No register at all still fails outside a repo with a base, against contract open question 6
**Where:** `kit/bin/check-lessons.mjs:115-118` (branch rule runs even when there is no register); test `kit/test/check-lessons.test.mjs:133-136`.
**Expected:** Contract open question 6: "No register file at all: ... nothing to check, exit 0."
**Actual:** Exit 1 in a folder without git, in a repo on `master` with no config, and in a repo with no commit, all with no register file. The test named "no register file: nothing to check" passes only because it sets `GITHUB_HEAD_REF=lesson/test`, which skips the branch rule.
**Repro:** `node kit/bin/check-lessons.mjs <empty temp folder>` → `lessons/team-lessons.md: cannot check the branch rule: ... is not a git repository.`, exit 1.
**Fix suggestion:** Either make the behavior match the contract (in a git repo a deleted register still needs the base, so only skip when no git and no register), or update ADR 0003 to say the missing-register case also fails closed, and rename the test so it does not claim more than it checks.

### BUG-005: [Minor] The "not a git repository" line says nothing to do, fires when git is missing, and does not match ADR 0003
**Where:** `kit/bin/check-lessons.mjs:79-80`; `docs/decisions/0003-lesson-check-no-base.md` Decision section ("fails the same way").
**Expected:** Every block message says what to do instead (criteria 3); the ADR describes the actual line.
**Actual:** With git not on PATH the check says the folder "is not a git repository". The line names no fix. The ADR says it fails the same way as the no-base case, whose line names the refs tried and the fix.
**Repro:** `PATH=C:\nowhere node kit/bin/check-lessons.mjs <a git repo>` (via `spawnSync` env) → `... is not a git repository.`, exit 1.
**Fix suggestion:** Check `spawnSync(...).error` (ENOENT) and say git was not found. For a real non-git folder, say what to do (run it in the repo root, or this check needs git; the guard covers non-git folders). Fix the ADR's wording.

### BUG-006: [Minor] A register path that cannot be read crashes with a stack trace
**Where:** `kit/bin/check-lessons.mjs:115-116`.
**Expected:** One problem per line (R1.1), as for a bad config.
**Actual:** If `lessonsPath` names a directory, `readFileSync` throws EISDIR and Node prints a stack trace (exit 1).
**Repro:** in an empty temp folder `mkdir -p lessons/team-lessons.md`, then `GITHUB_HEAD_REF=lesson/x node kit/bin/check-lessons.mjs .`.
**Fix suggestion:** Catch the read error and report `<path>: cannot read it: <message>`.

### BUG-007: [Nit] AC-00.1 matches a dev folder name only when a separator follows it
**Where:** `tests/kit-rules.test.mjs:16`.
**Expected:** AC-00.1: "a test greps `kit/` for the four dev folder names".
**Actual:** `see the specs folder` or `` `harness` `` would pass. Today's kit is clean either way.
**Repro:** `grep -nE "\b(evals|harness|specs)\b" kit -r` versus the test's regex.
**Fix suggestion:** Decide whether bare words count; if they do, drop the trailing `[\\/]` and let the test fail on "dev harness" in `kit/README.md:12`, then reword.

## Proposed cases

`evals/proposed/2026-12-01-evaluator.jsonl` (P-evaluator-01 to 05) and the note beside it, with open questions (case-only paths, skip-worktree, moving local `main`, non-bullet lessons) that need a person before promotion.
