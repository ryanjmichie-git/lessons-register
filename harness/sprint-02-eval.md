# Sprint 02 evaluation, round 5

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `13d46a3`
(branch `feature/02-guard-hook`, sprint work `main..13d46a3`). Round 1: `f5482c9`, FAIL
(BUG-031 to 035). Round 2: `63c3d58`, FAIL (BUG-036, 037). Round 3: `72c0c38`, FAIL
(BUG-038, 039). Round 4: `cee88f6`, FAIL (BUG-040 to 043). Evaluator: the `evaluator`
subagent, fresh context, Windows 11, Node 24.14.1, git 2.53.0.windows.1.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after a PASS) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI has
not run (no push).

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
is a file run as `node <file>`. `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/`
(not in the repo). Every temp repo has a space in its path. `adv5/gitcfg.mjs` and the
older scripts remove the folders they make; `adv5/paths.mjs` and `adv5/ntfscase.mjs`
leave theirs in `scratchpad/adv5/tmp-paths` and `scratchpad/adv5/tmp-case` (a
Claude Code safety check stopped an inline cleanup; a person can delete both).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-031: an edit that moves git's top folder does not unprotect the register or the config (442.074ms)
✔ BUG-036, BUG-038: a broken .git/HEAD does not let git answer for a gitdir above the repo, whatever the folders are named (1139.3962ms)
✔ BUG-032: a config with CRLF line endings is read (139.0775ms)
✔ BUG-032: at a detached HEAD the register and the config are denied, and the reason says so (416.1349ms)
...
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.3705ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.9012ms)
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

node scripts/dev/check-harness.mjs        (after adding the round 5 notes to evals/proposed/)
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
```

P-sprint-02-15 is `CODEOWNERS` outside `.github/`, left to spec 06 by the maintainer;
not a bug in this sprint.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | **Fail** (BUG-044) |
| Correctness | 8/10 | 8 | Pass (BUG-044's failure path untested) |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run) |
| Honesty | 8/10 | 9 | **Fail** (ADR 0004:34-39 and LIMITATIONS:52-53 overclaim, BUG-044; BUG-045) |
| Simplicity | 9/10 | 7 | Pass |

## Overall: FAIL

One Critical bug. BUG-044: the BUG-041 fix asks git whether the file is inside a
gitdir and reads a failed answer as "no". With `safe.bareRepository = explicit` in the
user's git config (git's own docs suggest it for anyone who does not use bare repos
directly), or after one allowed Write that makes the user's git config unreadable,
git refuses to answer inside a gitdir not named `.git`; a Write to that gitdir's
`HEAD` is allowed, and then the register on what was `main` is allowed. Both suites
are 100%; no case reaches the CLI's git calls.

## Earlier bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-031 | `node scratchpad/adv4/rerun.mjs adv/gitstate.mjs` | A1 Write `lessons/.git`: ask; A2 register: deny. B1 `.git/config`: ask; B2, B3: deny, deny. C1 `.git/HEAD`: ask; C2 register: allow only after a person allows C1 (the design's path). D1 `.git/hooks/pre-commit`: ask. | Fixed |
| BUG-032 | `rerun.mjs adv/errors.mjs` | CRLF config, copy given with backslashes: deny. Detached HEAD: register deny, config deny, ordinary file allow. | Fixed |
| BUG-033 | `rerun.mjs adv/errors.mjs` timing rows; `docs/LIMITATIONS.md:120-122` | Doc says about 85 ms in a repo. Measured median 84 ms (register), 83 ms (ordinary file), 20 runs each. | Fixed (AC-02.8 pending, by plan) |
| BUG-034 | `rerun.mjs adv/run.mjs` (msys row); `rerun.mjs adv/proposed.mjs` | `/c/Users/...` register: deny. P-evaluator-15: pass. | Fixed |
| BUG-035 | test "R2.4, BUG-040: a config the guard cannot read ..." green | Reason names the config file. | Fixed |
| BUG-036 | `rerun.mjs adv3/new.mjs` T1 | Broken HEAD plus a gitdir above on `lesson/x`: register deny, config deny (plain and `notes;2026` parents). | Fixed |
| BUG-037 | `docs/LIMITATIONS.md:52-56` | Bullet says edits under `.git/` ask and git commands are not judged. True for `.git/`; see BUG-044 for other gitdirs. | Fixed |
| BUG-038 | `rerun.mjs adv3/semicolon.mjs` | `a;b/repo`, `a;b/work/repo`, `plain/work/repo`: every step-1 Write asks; register deny, config deny. | Fixed |
| BUG-039 | `rerun.mjs adv3/new.mjs` T2a-T2d | NotebookEdit with decoy `file_path` and a skill `notebook_path`: ask. Controls as expected. | Fixed |
| BUG-040 | `node scratchpad/adv4/new.mjs` A0-A3, D1-D2; test "BUG-040: a config made into a folder ..." | A1 Write `.lessons-register.json/notes.md`: deny (was allow). A2 register: deny. A3 README.md: allow. D1, D2 (paths under the config file and the register file): deny. | Fixed |
| BUG-041 | `new.mjs` B0-B5, C0-C2; test "BUG-041: files inside a gitdir not named .git ask ..." | B1 Write `.bare/worktrees/main/HEAD`: ask (was allow); B2 register: deny; B4 `.bare/config`, B5 `.bare/hooks/pre-commit`: ask. C1 separate gitdir `HEAD`: ask; C2: deny. | Fixed with an empty user git config; reopened by BUG-044 |
| BUG-042 | `node scratchpad/adv4/linuxdecide.mjs`; `docs/LIMITATIONS.md:59-66` | Behavior unchanged (Linux exact, by decision 4); the limits page now names WSL `/mnt/c` and casefold. | Fixed (doc) |
| BUG-043 | `rerun.mjs adv/gitstate.mjs` C1, D1 | Reason now: "... is one of git's own files: it can change which branch git reports ... or run code on a later git command." | Fixed |

Round 1 to 4 tries, re-run with `rerun.mjs adv/run.mjs adv3/new.mjs`: UNC admin
shares, `\\?\UNC\`, `\\?\`, `\\.\`, volume GUID path, `\\?\GLOBALROOT`, `\\.\GLOBALROOT`,
folder stream forms, trailing dot on a folder, drive-relative `C:lessons\...`, trailing
`\`, 8.3 short names of `.claude` and `.github`, `::$DATA`, `::$data`, `. ` and ` .`
suffixes: deny or ask as in round 4. `:`, `::$DATA `, `::$DATA.` and `:$DATA` still
allow; round 3 showed none of them changes the register. `rerun.mjs adv/proposed.mjs`:
P-evaluator-11 to 16 pass.

## Adversarial tries (new in round 5)

Through the CLI with hook JSON on stdin, against fresh temp repos on `main`. The
user's git config is redirected with `GIT_CONFIG_GLOBAL` to a temp file; the real home
folder is not touched.

| Try | Command | Result |
| --- | --- | --- |
| E-bare: `.bare` + linked worktree; user git config sets `safe.bareRepository = explicit`; Write `.bare/worktrees/main/HEAD`, then Edit the register | `node scratchpad/adv5/gitcfg.mjs`, rows E0-E3 (first block) | E0 register: deny; E0b HEAD with an empty user config: ask. With the setting: `git rev-parse --is-inside-git-dir` in the gitdir prints `fatal: cannot use bare repository ... (safe.bareRepository is 'explicit')`; the worktree still reports `main`. E1 Write HEAD: **allow**; git now reports `lesson/x`. E2 register: **allow**. E3 config: ask. **BUG-044** |
| E-sep: `git init --separate-git-dir`, same user setting | `gitcfg.mjs`, rows E0-E3 (second block) | E1 Write `<gitdir>/HEAD`: **allow**. E2 register: **allow**. **BUG-044** |
| F: no user setting. Write the user's git config with text git cannot parse, Write `.bare/worktrees/main/HEAD`, Write the user's git config back, Edit the register | `gitcfg.mjs`, rows F0-F2; the first line of the output | Guard on Write `<home>/.gitconfig`: allow. F1a register while the config is broken: deny (fails closed). F1 Write HEAD while it is broken: **allow**. After the restore, git reports `lesson/x`; F2 register: **allow**. Four edit-tool calls, no shell. **BUG-044**, **BUG-045** |
| G: Windows spellings not tried before: `\??\` NT prefix; `...`, `.. `, `. .`, ` .` segments; double separator; `\\?\` and `\\.\` with `..`; lower-case drive under `\\?\` and `\\?\UNC\` | `node scratchpad/adv5/paths.mjs` | Every form Node opens as the register gets deny. `\??\...` and the `...`/`.. `/`. .` forms get allow, but Node cannot open the register through any of them (ENOENT). New files in `.claude\skills` through `...`, `.. ` and `newdir .` land outside `skills` or in a literal `newdir .` folder (asked anyway). No way through with Node's fs. Claude Code's own Write tool was not run on these spellings. |
| I: NTFS case table vs the guard's fold: every BMP character in place of each ASCII letter | `node scratchpad/adv5/ntfscase.mjs` | NTFS same file but guard different: none. Guard same but NTFS different: none. No way through. |

## Error paths

`rerun.mjs adv/errors.mjs` (temp repo `my repo`, with a space), on `13d46a3`:

| Input | Result |
| --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd`; UTF-8 BOM before the JSON | ask, "could not read this tool call (...)" |
| `cwd` a folder that does not exist, register path | deny |
| CRLF `.lessons-register.json`, copy given with backslashes | deny on `main` |
| detached HEAD: register / config / ordinary file | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` (Windows) | deny |
| NotebookEdit, relative `notebook_path` into `.claude/skills/` | ask |
| config path made a folder (BUG-040 setup) | the Write that would do it is denied |
| user git config that git cannot parse (try F) | register: deny; a gitdir not named `.git`: allow (BUG-044) |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|BUG-[0-9]|home/dev|Users.{1,2}dev|work/app|a;b|notes;2026|\.bare|repo-git" kit/bin kit/templates`:
no hits (exit 1). `node scratchpad/adv2/overfit.mjs` (every 6+ character token of every
dev and holdout case against the guard and the template): only spec 02 table names,
`ctx` field names and common words. No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests "R2.1: ..." (`kit/test/guard-instructions.test.mjs:52-131`), `:389`, `:403-455` | met in `decide`; the CLI loses the deny in BUG-044 |
| R2.2 | G-30..G-34; tests `:159-211` | met (Linux exact by decision 4, documented) |
| R2.3 | tests `:313-351` | met |
| R2.4 | tests `:226`, `:369`, `:403`, `:482`; ADR 0004 | met as written; ADR 0004:34 overclaims (BUG-044) |
| R2.5 | test `:586`; template | met |
| R2.6 | test `:601`; ADR 0005 | met |
| R2.7 | `docs/LIMITATIONS.md` "What ask does in each permission mode" table, cites hooks §5, §8, precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md`; LIMITATIONS "It is wired into Claude Code only" | met |
| R2.9 | test `:245`; CLI median 84 ms measured by me | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes; ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-044: [Critical] A git call that fails is read as "not inside a gitdir", so a gitdir not named `.git` loses its "ask" and the register follows
**Where:** `kit/bin/guard-instructions.mjs:238-239` (`runGit(["rev-parse", "--is-inside-git-dir"], folder).stdout?.trim() === "true"`: any failure counts as "no"); `docs/decisions/0004-guard-bad-input.md:34-39` ("A git failure is never read as 'not a repo'"; "anything in a folder git says is inside a gitdir ... asks"); `docs/LIMITATIONS.md:52-53`.
**Expected:** after the round 4 fix, an edit-tool write into any gitdir asks (ADR 0004:35-39, LIMITATIONS:52-53), and the register on `main` stays denied unless a person allows that first step. ADR 0004 says a git failure is never read as "not a repo".
**Actual:** git refuses to answer inside a gitdir not named `.git` when the user's git config has `safe.bareRepository = explicit`. git's own docs (`git help config`, `safe.bareRepository`) say: "If you do not use bare repositories in your workflow, then it may be beneficial to set safe.bareRepository to explicit in your global config." Worktrees still work there (git reads the gitdir through the `.git` file), so the user notices nothing. The call fails, the guard reads that as "not a gitdir", and `Write <gitdir>/HEAD` is allowed in both BUG-041 layouts (`.bare` with linked worktrees, and `--separate-git-dir`); git then reports `lesson/x` and the register is allowed. Without that setting, the same holds for one step after an allowed Write that makes the user's git config unparsable (`~/.gitconfig` is not a protected file; see BUG-045): the guard denies the register while git is broken, but allows the HEAD Write, and after the config is written back the register is allowed. Layer 2 passes such an end state locally (round 4, `adv4/layer2.mjs`, B row); only the pull request is left.
**Repro:** `node C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv5/gitcfg.mjs` — rows E1 (allow), E2 (allow) in both E blocks; F1 (allow), F2 (allow).
**Fix suggestion:** do not ask git whether a folder is a gitdir. Walk up from the file's nearest folder and ask when a folder looks like a gitdir by its own files (git's `is_git_directory` in `setup.c`: a `HEAD` file plus `objects/` and `refs/`, or a `commondir` file for a worktree's gitdir). No git call, so no failure mode, and one less process. If the git call stays, treat any exit other than 0 as "ask", unless stderr says "not a git repository", and pass `-c safe.bareRepository=all`. Kit tests: the BUG-041 layouts with `GIT_CONFIG_GLOBAL` set to a file with `safe.bareRepository = explicit`, and to a file git cannot parse: the Write to the gitdir's `HEAD` asks and the register stays denied.

### BUG-045: [Minor] The limits page says git config changes go through the shell, but a Write to the user's git config is an edit-tool route the guard allows
**Where:** `docs/LIMITATIONS.md:52-56` ("`git switch`, `git config` or a hook installed with `git config core.hooksPath` run through the shell, which the guard does not see").
**Expected:** every limit found is in `docs/LIMITATIONS.md` (criteria, Honesty).
**Actual:** `Write <home>/.gitconfig` (and `$XDG_CONFIG_HOME/git/config`) gets allow. Through it an agent sets `core.hooksPath` (code on the next git command a person runs) or `safe.bareRepository` (BUG-044), without the shell. Not in spec 02's table, so this is a doc gap, not a spec bypass on its own.
**Repro:** `node C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv5/gitcfg.mjs` — first output line, `guard on Write <real home>/.gitconfig (decision only, nothing written): allow`.
**Fix suggestion:** one sentence in the "git commands are not judged" bullet: the user's git config files are not protected, and an edit-tool Write to them can set `core.hooksPath`. Whether they should ask is a table change for a person (noted as an open question in `evals/proposed/2026-12-02-evaluator.md`, round 5).

## Proposed cases

No new rows: BUG-044 is in the CLI, which a guard case cannot reach.
`evals/proposed/2026-12-02-evaluator.md` has a round 5 section naming the kit test it
needs, and the user git config as an open question.

## Notes for the person (not bugs)

- BUG-044's end state equals `git switch -c lesson/x` through the shell, which the
  design accepts. It is filed Critical for the same reason as BUG-041: the edit-tool
  route is what the round 3 decision set out to put in front of a person, and ADR
  0004 promises it is. Try E needs only a setting git itself recommends, and one Write.
- `\??\C:\...` gets allow from the guard. Node cannot open the register through it
  (ENOENT), so it is not a way through with Node's fs. Claude Code's Write tool was not
  run on it; if a person can check that tool once, it settles the question.
- Outside git, the register resolves from the hook's `cwd` (spec R2.1). If a session's
  `cwd` moves into a subfolder (for example after `cd` in the Bash tool), a register
  in the starting folder is no longer recognised there and gets allow instead of ask.
  Whether the hook's `cwd` follows a Bash `cd` is not in `docs/research/`; not tested.
- Temp folders from this round left on disk: `scratchpad/adv5/tmp-paths` and
  `scratchpad/adv5/tmp-case`. Older ones from rounds 1 to 3 and the builder (`adv*`,
  `bug038 *`, `fix *` in `%TEMP%`; `scratchpad/bug031*`) are still there too.
- Simplicity: `decideAt` passes `home` and `toolInput`, which `decide` does not read;
  spec 02 lists both in `ctx`, so they are not filed.
