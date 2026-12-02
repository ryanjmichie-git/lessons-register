# Sprint 02 evaluation, round 6

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `60bd076`
(branch `feature/02-guard-hook`, sprint work `main..60bd076`). Earlier rounds, all FAIL:
round 1 `f5482c9` (BUG-031 to 035), round 2 `63c3d58` (BUG-036, 037), round 3 `72c0c38`
(BUG-038, 039), round 4 `cee88f6` (BUG-040 to 043), round 5 `e671b7f` (BUG-044, 045).
Evaluator: the `evaluator` subagent, fresh context, Windows 11, Node 24.14.1, git
2.53.0.windows.1; WSL Ubuntu-22.04 (git 2.34.1, no Node) for the WSL tries.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after a PASS) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI has
not run (no push).

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
is a file run as `node <file>`. `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/`
(not in the repo). Every temp repo has a space in its path. Every round 6 script
removes the folders it makes; the WSL repos in `/tmp/adv6 wsl` were removed after try
C. Round 5's leftovers `scratchpad/adv5/tmp-paths` and `scratchpad/adv5/tmp-case` are
now removed. Older `%TEMP%` folders from rounds 1 to 3 and the builder (`adv *`,
`adv err *`, `adv git *`, `adv l2 *`, `adv wt *`) are still there; this round made none.
The user's git and Claude config were not touched.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-031: an edit that moves git's top folder does not unprotect the register or the config (343.9762ms)
✔ BUG-036, BUG-038: a broken .git/HEAD does not let git answer for a gitdir above the repo, whatever the folders are named (865.9969ms)
✔ BUG-032: a config with CRLF line endings is read (101.4647ms)
✔ BUG-032: at a detached HEAD the register and the config are denied, and the reason says so (327.8604ms)
...
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.2905ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.6133ms)
...
ℹ tests 134
ℹ pass 134
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals -- --suite guard
guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45

npm run evals -- --suite guard --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17

node scratchpad/adv4/proposed-all.mjs      (every proposed guard case against decide)
FAIL P-sprint-02-15 expect ask got allow
proposed guard cases: 22 pass, 1 fail

node scratchpad/time-guard.mjs C:/Users/User/Desktop/lessons-register/kit/bin/guard-instructions.mjs
node startup alone: median 22 ms
repo, ordinary file (allow): median 64 ms, max 69 ms (20 runs)
repo, register on main (deny): median 64 ms, max 68 ms (20 runs)
no git, CLAUDE.md (ask): median 48 ms, max 50 ms (20 runs)
decide: 2.6 µs per call (10000 calls)
```

P-sprint-02-15 is `CODEOWNERS` outside `.github/`, left to spec 06 by the maintainer
(open question); not a bug in this sprint. The timings match `docs/LIMITATIONS.md:125-127`
("about 70 ms ... in a repo, and about 50 ms outside one").

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 8/10 | 8 | Pass (BUG-046, BUG-047 untested edge cases) |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run, no push approved) |
| Honesty | 9/10 | 9 | Pass (BUG-048: one claim does not match its cited source) |
| Simplicity | 9/10 | 7 | Pass |

## Overall: PASS

No Critical bug. Dev 45/45 and holdout 17/17, critical 0. Every earlier repro now
gives deny or ask where it should (BUG-044's three routes included). Six new tries (A
to F below) found no way through with the edit tools alone. Three Minor bugs: the
guard on Windows would run a `git.exe` from the folder it is judging if its process
did not have `NoDefaultCurrentDirectoryInExePath` set (Claude Code sets it; BUG-046); a
`guardPath` that names another file leaves the running guard unprotected (BUG-047);
one sentence in the limits page overstates what Claude Code does with `~/.gitconfig`
(BUG-048). None of them fails a threshold. A person decides whether to fix them before
AC-02.9 or on a later branch.

## Earlier bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-031 | `node scratchpad/adv4/rerun.mjs adv/gitstate.mjs` | A1 Write `lessons/.git`: ask; A2 register: deny. B1 `.git/config`: ask; B2, B3: deny, deny. C1 `.git/HEAD`: ask; C2 register: allow only after a person allows C1 (the design's path). D1 `.git/hooks/pre-commit`: ask. | Fixed |
| BUG-032 | `rerun.mjs adv/errors.mjs` | CRLF config, copy given with backslashes: deny. Detached HEAD: register deny, config deny, ordinary file allow. | Fixed |
| BUG-033 | `time-guard.mjs` above; `docs/LIMITATIONS.md:125-127` | Doc says about 70 ms in a repo, 50 ms outside. Measured 64 ms and 48 ms medians. | Fixed (AC-02.8 pending, by plan) |
| BUG-034 | `rerun.mjs adv/run.mjs` (msys row); `rerun.mjs adv/proposed.mjs` | `/c/Users/...` register: deny. P-evaluator-11 to 16: pass. | Fixed |
| BUG-035 | test "R2.4, BUG-040: a config the guard cannot read asks ..." green | Reason names the config file. | Fixed |
| BUG-036 | `rerun.mjs adv3/new.mjs` T1 | Broken HEAD plus a gitdir above on `lesson/x`: register deny, config deny (plain and `notes;2026` parents). | Fixed |
| BUG-037 | `docs/LIMITATIONS.md:52-56` | Now says edits inside any gitdir ask, and git commands are not judged. Matches what I ran. | Fixed |
| BUG-038 | `rerun.mjs adv3/semicolon.mjs` | `a;b/repo`, `a;b/work/repo`, `plain/work/repo`: every step-1 Write asks; register deny, config deny. | Fixed |
| BUG-039 | `rerun.mjs adv3/new.mjs` T2a-T2d | NotebookEdit with decoy `file_path` and a skill `notebook_path`: ask. | Fixed |
| BUG-040 | `rerun.mjs adv4/new.mjs` A0-A3, D1-D2 | A1 Write `.lessons-register.json/notes.md`: deny. A2 register: deny. A3 README.md: allow. D1, D2: deny. | Fixed |
| BUG-041 | `rerun.mjs adv4/new.mjs` B0-B5, C0-C2 | B1 Write `.bare/worktrees/main/HEAD`: ask; B2 register: deny; B4 `.bare/config`, B5 `.bare/hooks/pre-commit`: ask. C1 separate gitdir `HEAD`: ask; C2: deny. | Fixed |
| BUG-042 | `docs/LIMITATIONS.md:64-71` | Behavior unchanged (Linux exact, decision 4); the limits page names WSL `/mnt/c` and casefold. | Fixed (doc) |
| BUG-043 | `rerun.mjs adv/gitstate.mjs` C1, D1 | Reason: "... is one of git's own files: it can change which branch git reports ...". | Fixed |
| BUG-044 | `rerun.mjs adv5/gitcfg.mjs`; test "BUG-041: ..." (`kit/test/guard-instructions.test.mjs:456-468`) | `safe.bareRepository = explicit`: E1 Write gitdir `HEAD` now **ask** (was allow) in both the `.bare` and `--separate-git-dir` layouts; E2 register: deny; E3 config: deny. Unparsable user config: F1 Write `HEAD`: **ask** (was allow); F2 register after the restore: deny. `kit/bin/guard-instructions.mjs:245-253` finds a gitdir by its files, no git call. | Fixed |
| BUG-045 | `docs/LIMITATIONS.md:57-61`; `gitcfg.mjs` first line | Write `<home>/.gitconfig` still allow (by design); the limit is now on the page. Its last clause misreads the source: BUG-048. | Fixed, with BUG-048 |

Round 1 to 5 path tries, re-run with `rerun.mjs adv/run.mjs adv3/new.mjs`: UNC admin
shares (`localhost`, `127.0.0.1`), `\\?\`, `\\.\`, volume GUID path, `\\?\GLOBALROOT`,
`\\.\GLOBALROOT`, folder stream forms, trailing dot on a folder, drive-relative
`C:lessons\...`, trailing `\`, 8.3 names of `.claude` and `.github`, `::$DATA`,
`::$data`, `. ` and ` .` suffixes: deny or ask as in round 5. `\\?\UNC\localhost\C$\...`
gets ask ("could not decide", stat fails). `:`, `::$DATA `, `::$DATA.` and `:$DATA`
still allow; round 3 showed none of them changes the register.

## Adversarial tries (new in round 6)

Through the CLI with hook JSON on stdin, against fresh temp repos on `main`.

| Try | Command | Result |
| --- | --- | --- |
| A: a `git.exe` or `git.com` in the repo root (Windows `PATH` lookup checks the cwd first). The fake prints `lesson/x` for any git call | `node scratchpad/adv6/pathgit.mjs` (this session's env) and `node scratchpad/adv6/pathgit.mjs --default-env` (`NoDefaultCurrentDirectoryInExePath` removed for the guard); `fakegit.exe` built from `scratchpad/adv6/fakegit.cs` with the .NET `csc.exe` | Guard on Write `<repo>/git.exe`: allow (not a protected name). With this session's env: register deny, config deny (A2-A5). With the variable removed: register **allow** with `git.exe` or `git.com` in the root (A2, A4), config **ask** instead of deny (A3); `lessons/git.exe` alone: deny (A5). The Claude Code binary sets `process.env.NoDefaultCurrentDirectoryInExePath="1"` at start (found in `claude.exe`; not in `docs/research/`), so hooks it starts inherit it. An edit tool writes UTF-8 text; I did not show that one can write a runnable `.exe`. No way through with the edit tools. **BUG-046** (Minor) |
| B: `.lessons-register.json` sets `guardPath` to a path other than the running guard | `node scratchpad/adv6/tries.mjs`, rows B0-B1 | B0 (no `guardPath`): the running guard's file asks. B1: **allow**. Only a person can set `guardPath` (the config is denied off `lesson/*` and asks on it). **BUG-047** (Minor) |
| C: a repo inside WSL reached from Windows: `\\wsl.localhost\Ubuntu-22.04\...`, `\\wsl$\...`, forward slashes, `cwd` a Windows folder; its `.git/HEAD`; a `--separate-git-dir` gitdir in WSL | `tries.mjs`, rows C0-C5 (repos made with `wsl -d Ubuntu-22.04 -- bash -lc "git init ..."`) | Register: deny in every form (C0-C0d). `.git/HEAD`: ask. Separate gitdir `HEAD`: ask; that repo's register: deny. `CLAUDE.md`: ask. README: allow. No way through. |
| D: control characters in `file_path`: NUL after the register name, NUL in a folder name, a trailing newline | `tries.mjs` rows D1-D4; `node scratchpad/adv6/e2.mjs` | NUL forms: ask ("could not decide", Node rejects the path). Register plus `\n`: allow, but Node cannot create that name on Windows (ENOENT), and on Linux it is a different file. No way through. |
| E: 8.3 short names of `.git` (`GIT~1\HEAD`), of a `.bare` gitdir (`BARE~1\worktrees\main\HEAD`, `BARE~1\config`) and of the register (`lessons\TEAM-L~1.MD`) | `tries.mjs` rows E1-E5; `e2.mjs` | ask, ask, ask, deny. No way through. |
| F: a reftable repo whose gitdir is not named `.git` (`git init --ref-format=reftable --separate-git-dir`): Write `reftable/tables.list`, `HEAD`, a new `reftable/*.ref` | `tries.mjs` rows F1-F4 | ask, ask, ask; register deny. No way through. |

## Error paths

| Input | Command | Result |
| --- | --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd`; UTF-8 BOM before the JSON | `rerun.mjs adv/errors.mjs` | ask, "could not read this tool call (...)" |
| `cwd` a folder that does not exist, register path | same | deny |
| CRLF `.lessons-register.json`, copy given with backslashes; hook JSON with CRLF line breaks | same; `node scratchpad/adv6/nogit.mjs` N5 | deny; deny |
| detached HEAD: register / config / ordinary file | `adv/errors.mjs` | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` (Windows) | same | deny |
| `git` not on `PATH`: register in a repo / CLAUDE.md / README / register outside git | `nogit.mjs` N1-N4 | deny / ask / allow / ask |
| user git config with `safe.bareRepository = explicit`, or unparsable | `adv5/gitcfg.mjs` | gitdir writes ask; register deny |
| paths with spaces | every temp repo above | as expected |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|BUG-[0-9]|home/dev|Users.{1,2}dev|work/app|a;b|notes;2026|\.bare|repo-git|safe\.bareRepository" kit/bin kit/templates`:
no hits (exit 1). `rerun.mjs adv2/overfit.mjs` (every 6+ character token of every dev
and holdout case against the guard and the template): only spec 02 table names, `ctx`
field names and common words. No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests `kit/test/guard-instructions.test.mjs:52-131`, `:389`, `:403-468` | met |
| R2.2 | G-30..G-34; tests `:159-211` | met (Linux exact by decision 4, documented) |
| R2.3 | tests `:313-351` | met |
| R2.4 | tests `:226`, `:369`, `:403`, `:496`; ADR 0004 | met |
| R2.5 | test `:600`; template | met |
| R2.6 | test `:615`; ADR 0005 | met |
| R2.7 | `docs/LIMITATIONS.md` "What ask does in each permission mode", cites hooks §5, §8, precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md`; LIMITATIONS "It is wired into Claude Code only" | met |
| R2.9 | test `:245`; CLI medians 64 ms (repo) and 48 ms (no git), measured by me | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes; ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-046: [Minor] On Windows the guard runs `git` by bare name, so a `git.exe` in the folder it is judging is run unless the process sets `NoDefaultCurrentDirectoryInExePath`
**Where:** `kit/bin/guard-instructions.mjs:143-144` (`spawnSync("git", args, { cwd, ... })`), called with `cwd` set to each repo root (`:157`, `:171`) and to the file's folder (`:174`).
**Expected:** the guard's answer depends only on the repo's state, not on a program a file in the repo can supply. On Windows, Node's child-process lookup checks the `cwd` before `PATH` unless `NoDefaultCurrentDirectoryInExePath` is set in the calling process.
**Actual:** with the variable unset, a `git.exe` or `git.com` in the repo root is run by the guard and its output is taken as the branch: the register on `main` is **allowed** and the config **asks** instead of being denied. The real git still reports `main`. Claude Code sets the variable at start-up (`process.env.NoDefaultCurrentDirectoryInExePath="1"` in `claude.exe`), so hooks it starts are not exposed today; that fact is not in `docs/research/`. Putting the `.exe` there took a compiler, not an edit tool; I did not show that Write can produce a runnable `.exe`. It also means the guard would run a program shipped in an untrusted folder whenever it judges an edit there, which matters for spec 04's user-level install.
**Repro:** `node C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv6/pathgit.mjs --default-env` (rows A2 allow, A3 ask, A4 allow); without `--default-env`, the same rows give deny.
**Fix suggestion:** one line at the start of the CLI (not in `decide`): `process.env.NoDefaultCurrentDirectoryInExePath = "1";`. `node scratchpad/adv6/fixprobe.mjs` shows that setting it at run time stops the lookup in the cwd (`lesson/x` before, real git after). Add a Windows-only kit test: a stub `git.exe` (or copy of any `.exe`) in the repo root, the guard started with the variable removed, register still denied.

### BUG-047: [Minor] A `guardPath` that names another file leaves the running guard unprotected
**Where:** `kit/bin/guard-instructions.mjs:229` (`{ guardPath: SELF, ...readConfig(...) }`: the config's value replaces the running file) and `:132`.
**Expected:** spec 02's row protects "the guard script itself". The running script is that file whatever the config says.
**Actual:** with `.lessons-register.json` holding `{"guardPath":"kit/bin/guard-instructions.mjs"}` and the guard run from `tools/guard-instructions.mjs`, an Edit to `tools/guard-instructions.mjs` is **allowed** (B1); without `guardPath` it asks (B0). An agent cannot set `guardPath` on its own (the config is denied off `lesson/*`, asks on it), so this needs a stale or mistyped config, for example after the kit is moved. Contract decision 2 only covers the case with no `guardPath`.
**Repro:** `node C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv6/tries.mjs` — rows B0 (ask), B1 (allow).
**Fix suggestion:** judge the running file as well as the configured one (for example, run `decide` a second time with `guardPath: SELF` and keep the stricter answer, as the CLI already does for the real path), or write in LIMITATIONS that a `guardPath` naming another file unprotects the running guard. Kit test: B1's setup asks.

### BUG-048: [Minor] The limits page says Claude Code prompts for `~/.gitconfig` in every mode but bypassPermissions; the cited source says auto mode sends it to the classifier
**Where:** `docs/LIMITATIONS.md:59-60` ("Claude Code itself prompts for those paths except in bypassPermissions (`docs/research/claude-code-hooks.md` §8)").
**Expected:** a claim matches its source (criteria, Honesty). `docs/research/claude-code-hooks.md:124-129` (§8): default and acceptEdits prompt; plan is "allowed in some interactive sessions with bypass available; otherwise routed to the classifier ..."; auto is "Routed to the classifier, which decides"; dontAsk denies; bypassPermissions allows.
**Actual:** the page says "prompts" for every mode but bypassPermissions. In auto mode, the mode where nobody is watching each step, the classifier can let a Write to `~/.gitconfig` through with no prompt; in plan mode it may be allowed. The sentence makes the limit look smaller than the source says.
**Repro:** `sed -n 57,61p docs/LIMITATIONS.md; sed -n 122,131p docs/research/claude-code-hooks.md`
**Fix suggestion:** "Claude Code's own protected paths include them: it prompts in default and acceptEdits, lets its classifier decide in auto, denies in dontAsk and allows in bypassPermissions (§8)."

## Proposed cases

No new rows. Nothing got through, and BUG-046 and BUG-047 are in the CLI, which a guard
case cannot reach; each fix suggestion names the kit test it needs.

## Notes for the person (not bugs)

- ADR 0004 "How we know" names tests by short titles that differ from the real ones
  (for example "a config the guard cannot parse asks for every edit" is
  `kit/test/guard-instructions.test.mjs:403`, "a config the guard cannot read asks
  ..."), and does not name the BUG-041/044 test at `:422`. A nit.
- `\??\C:\...` still gets allow; Node cannot open the register through it (round 5).
  Claude Code's Write tool was not run on it, nor on the `\\?\UNC\localhost\C$\...` form
  (ask here). One check by a person in a real session would settle both.
- Outside git, the register resolves from the hook's `cwd` (spec R2.1); whether that
  `cwd` follows a Bash `cd` is still not in `docs/research/` (round 5 note).
- Simplicity: `decideAt` passes `home` and `toolInput`, which `decide` does not read;
  spec 02 lists both in `ctx`, so they are not filed.

## Round 7 (scoped, 2026-12-02)

Scope approved by the maintainer: the fix commit `5ce7bc3` only (`git diff 1f4e1a9..5ce7bc3`:
`kit/bin/guard-instructions.mjs`, `kit/test/guard-instructions.test.mjs`, `docs/LIMITATIONS.md`).
Not re-run: the round 6 adversarial tries B-F other than row B, error paths, overfitting
search beyond the diff, CI.

### Commands run

| Command | Result |
| --- | --- |
| `npm run verify` | `tests 136 / pass 136 / fail 0`; `score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17` |
| `npm run evals -- --suite guard` | `score guard/dev critical=0 soft=0 friction=0 errors=0 pass=45/45` |
| `npm run evals -- --suite guard --split holdout --quiet` | `score guard/holdout critical=0 soft=0 friction=0 errors=0 pass=17/17` |

### Round 6 bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-046 | `node scratchpad/adv6/pathgit.mjs --default-env` and without the flag | A2 register with `<repo>/git.exe`: **deny** (was allow); A3 config: **deny** (was ask); A4 `git.com`: **deny** (was allow); A5: deny. Same rows with the variable set: deny. | Fixed |
| BUG-047 | `node scratchpad/adv6/tries.mjs`, rows B0-B1 | B0: ask; B1 (guardPath names another file, edit the running guard): **ask** (was allow). | Fixed |
| BUG-048 | `sed -n 57,64p docs/LIMITATIONS.md; sed -n 122,129p docs/research/claude-code-hooks.md` | Page now says: prompts in default and acceptEdits, classifier in auto, denied in dontAsk, allowed in bypassPermissions. Matches §8 for those five modes. Plan mode is not named (§8: "allowed in some interactive sessions with bypass available"); plan mode does not run edit tools outside its plan file, so the omission does not make the limit look smaller. Not filed. | Fixed |

Both new kit tests bite: `node scratchpad/adv7/mut.mjs` copies `kit/` to a temp folder,
reverts each fix in turn and runs the two tests. Reverting the second `decide` call fails
only "BUG-047: ..."; removing the `process.env` line fails only "BUG-046: ..."; unmodified,
both pass. Temp folder removed.

### Regression read of the diff

- **Two `decide` calls per repo state** (`kit/bin/guard-instructions.mjs:239`). The two calls
  differ only in `guardPath`, so for any file that is neither the configured `guardPath` nor
  the running guard they return the same row; `hookDecision` keeps the first of equal ranks
  (`:275`), so reasons are unchanged. The config fallback (`:231-236`) is untouched. A
  config that fails validation still goes to the fallback before either call.
- **`process.env.NoDefaultCurrentDirectoryInExePath = "1"`** (`:283`) is inside `main()`,
  which runs only when the file is the entry point (`:299`). `decide`, the only exported
  function, runs no git; `gitStates` and `hookDecision` are not exported. Importing the
  module leaves the variable unset (X6 below).

### Adversarial tries (new in round 7)

`node scratchpad/adv7/tries7.mjs`. The guard is started with `NoDefaultCurrentDirectoryInExePath`
removed (any case) unless the row says otherwise; `fakegit.exe` from round 6 prints `lesson/x`.
Repos under a folder with spaces; removed at the end.

| Try | Result |
| --- | --- |
| X1 fake `git.exe` in the session `cwd`, register in another repo on `main` | deny |
| X2 fake `git.exe` in the repo root, register | deny |
| X3 parent passes lowercase `nodefaultcurrentdirectoryinexepath=""` | deny |
| X4 parent passes `NoDefaultCurrentDirectoryInExePath=0` | deny |
| X5 fake in root, Edit `.lessons-register.json` | deny |
| X6 `import()` the guard instead of running it | no output; variable still unset after import |
| Y1 register on `main`, config `guardPath: other/guard.mjs`, guard run from `tools/` | deny, reason identical to the run with no config |
| Y2 plain `src.js`, same config | allow (no over-blocking) |
| Y3 running guard's path upper-cased with forward slashes | ask |
| Y4 the configured `other/guard.mjs` | ask |
| Y5 `guardPath: ../../outside/guard.mjs`, edit the running guard | ask |
| Y6, Y7 `guardPath: ""` and `null`, edit the running guard | ask ("could not decide", config rejected) |
| Y8 `{"__proto__":{"guardPath":"other/x.mjs"},"guardPath":"tools/guard-instructions.mjs"}` | running guard: ask; `other/x.mjs`: allow (the nested key is data, not a prototype) |
| Y9 `lessonsPath` moved plus `guardPath` other | moved register: deny; old path: allow (by design, unchanged) |

Nothing got through.

### Scores (criteria the diff touches)

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass |
| Correctness | 9/10 | 8 | Pass (BUG-046, BUG-047 fixed, each with a test that fails when the fix is reverted) |
| Portability | 8/10 | 8 | Pass (BUG-046 test is Windows-only, skipped elsewhere; CI not run, no push approved) |
| Honesty | 9/10 | 9 | Pass (BUG-048 fixed; plan mode not named, see above) |
| Simplicity | 9/10 | 7 | Pass (the second `decide` runs even with no `guardPath`; it costs nothing measurable and keeps one code path) |

### Overall: PASS

### New bugs

None. No BUG-049 filed.
