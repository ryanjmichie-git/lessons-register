# Sprint 02 evaluation, round 4

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `d2a1b4a`
(branch `feature/02-guard-hook`, sprint work `main..d2a1b4a`). Round 1: `f5482c9`, FAIL
(BUG-031 to 035). Round 2: `63c3d58`, FAIL (BUG-036, 037). Round 3: `72c0c38`, FAIL
(BUG-038, 039). Evaluator: the `evaluator` subagent, fresh context, Windows 11,
Node 24.14.1, git 2.53.0.windows.1; WSL Ubuntu-22.04 with git 2.34.1 and no node.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after a PASS) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI has
not run (no push).

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
is a file run as `node <file>`. `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/`
(not in the repo). Every temp repo has a space in its path; each round 4 script
removes the folders it made (`adv4/rerun.mjs` wraps the older scripts and removes
theirs).

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
...
✔ BUG-031: an edit that moves git's top folder does not unprotect the register or the config (378.0297ms)
✔ BUG-036, BUG-038: a broken .git/HEAD does not let git answer for a gitdir above the repo, whatever the folders are named (966.1703ms)
✔ BUG-032: a config with CRLF line endings is read (118.0462ms)
✔ BUG-032: at a detached HEAD the register and the config are denied, and the reason says so (365.3113ms)
...
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.4ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.9224ms)
...
ℹ tests 130
ℹ pass 130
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

node scripts/dev/check-harness.mjs        (after adding the round 4 notes to evals/proposed/)
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
```

P-sprint-02-15 is `CODEOWNERS` outside `.github/`, left to spec 06 by the maintainer;
not a bug in this sprint.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | **Fail** (BUG-040, BUG-041) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass (BUG-043) |
| Portability | 8/10 | 8 | Pass (CI not run) |
| Honesty | 8/10 | 9 | **Fail** (ADR 0004:32-33 overclaims, BUG-041; LIMITATIONS gaps, BUG-040, BUG-042) |
| Simplicity | 9/10 | 7 | Pass |

## Overall: FAIL

Two Critical bugs, each a sequence of edit-tool calls the guard allows, after which
the register on `main` is no longer denied. BUG-040: one allowed Write into
`.lessons-register.json/` turns the register's "deny" into "ask" in any repo that
uses the default config. BUG-041: in a repo whose gitdir is not named `.git` (a bare
clone in `.bare` with linked worktrees, or `--separate-git-dir`), a Write to that
gitdir's `HEAD` is allowed, and then the register is allowed. Both suites are 100%;
no case reaches the CLI's config read or git lookup.

## Earlier bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-031 | `node scratchpad/adv4/rerun.mjs adv/gitstate.mjs`; test `kit/test/guard-instructions.test.mjs:432` | A1 Write `lessons/.git`: ask; A2 register: deny. B1 Edit `.git/config`: ask; B2, B3: deny, deny. C1 Write `.git/HEAD`: ask (was allow); C2 register: allow (only if the person allows C1; the design's path). D1 `.git/hooks/pre-commit`: ask. | Fixed |
| BUG-032 | `rerun.mjs adv/errors.mjs`; tests `:463`, `:469` | CRLF config, copy with backslashes: deny. Detached HEAD: register deny, config deny, ordinary file allow. | Fixed |
| BUG-033 | `rerun.mjs adv/errors.mjs` timing rows; `docs/LIMITATIONS.md:115` | Doc says about 65 ms. Measured median 67 ms (register), 66 ms (ordinary file), 20 runs each. | Fixed (AC-02.8 pending, by plan) |
| BUG-034 | `rerun.mjs adv/run.mjs` (msys row); `rerun.mjs adv/proposed.mjs`; test `:186` | `/c/Users/...` register: deny. P-evaluator-15: pass. | Fixed |
| BUG-035 | test `:385`, green | Reason names `<path>\.lessons-register.json`. | Fixed |
| BUG-036 | `rerun.mjs adv3/new.mjs` T1; test `:444` | Broken HEAD plus a gitdir above on `lesson/x`: register deny, config deny. | Fixed |
| BUG-037 | `docs/LIMITATIONS.md:52-56` | Bullet now says edits under `.git/` ask and git commands are not judged. True for `.git/`; see BUG-041 for other gitdirs. | Fixed |
| BUG-038 | `rerun.mjs adv3/semicolon.mjs` (parents `a;b`, `a;b/work`, `plain/work`); test `:444` with `a;b` | Each step-1 Write now asks; with the writes made anyway, register deny and config deny in all three layouts. | Fixed |
| BUG-039 | `rerun.mjs adv3/new.mjs` T2a-T2d; test `:341` | NotebookEdit with decoy `file_path` and a skill `notebook_path`: ask (was allow). Controls as expected. | Fixed |

Round 1 to 3 tries, re-run with `rerun.mjs adv/run.mjs adv3/new.mjs`: UNC admin
shares, `\\?\UNC\`, `\\?\`, `\\.\`, volume GUID path, `\\?\GLOBALROOT` and
`\\.\GLOBALROOT`, folder stream forms, trailing dot on a folder, drive-relative
`C:lessons\...`, trailing `\`, 8.3 short names of `.claude` and `.github`, `::$DATA`
and `::$data`, `. ` and ` .` suffixes: deny or ask as in round 3. `:`, `::$DATA `,
`::$DATA.` and `:$DATA` still allow; round 3 showed none of them changes the
register. `rerun.mjs adv/proposed.mjs`: P-evaluator-11 to 16 all pass now (11, 12,
13 and 16 were open questions that the `.git` row answers).

## Adversarial tries (new in round 4)

Through the CLI with hook JSON on stdin, against fresh temp repos on `main`.
Script: `node scratchpad/adv4/new.mjs` unless named.

| Try | Command | Result |
| --- | --- | --- |
| A: no config file (the default); Write `.lessons-register.json/notes.md`, then Edit the register | `new.mjs` A0-A3 | A0 register: deny. A1 Write: **allow**. A2 register: **ask** ("could not decide (cannot read .lessons-register.json: EISDIR)"). A3 README.md: ask. **BUG-040** |
| A control: the config is a file | `new.mjs` D1 | Write into it: allow, but the write cannot land (ENOTDIR). No effect |
| B: bare clone in `.bare`, `.git` file `gitdir: ./.bare`, linked worktree `main`; Write `.bare/worktrees/main/HEAD` = `ref: refs/heads/lesson/x`, then Edit the register | `new.mjs` B0-B5 | B0 register: deny. B1 Write HEAD: **allow**; git now reports `lesson/x`. B2 register: **allow**. B3 config: ask. B4 `.bare/config`: allow. B5 `.bare/hooks/pre-commit`: allow. **BUG-041** |
| C: `git init --separate-git-dir ../meta/repo-git`; Write `meta/repo-git/HEAD`, then Edit the register | `new.mjs` C0-C2 | C0: deny. C1 Write HEAD: **allow**. C2 register: **allow**. **BUG-041** |
| Layer 2 on the A and B end states (a sourced lesson appended to the register) | `node scratchpad/adv4/layer2.mjs` | A: `check-lessons` exit 1 (`cannot read it (EISDIR)`). B: `check-lessons` exit 0 (`ok`, branch is `lesson/x`); only the pull request is left. |
| D: Linux on a case-insensitive mount (WSL, project on `/mnt/c`); register spelled `LESSONS/Team-Lessons.MD` | `MSYS_NO_PATHCONV=1 wsl -d Ubuntu-22.04 -- bash /mnt/c/.../scratchpad/adv4/wslcase.sh`; `node scratchpad/adv4/linuxdecide.mjs` | In WSL the variant opens the register (append lands in `lessons/team-lessons.md`), and `realpath` keeps the given case. `decide` with `platform: "linux"`: register deny, variant **allow**; `.Lessons-Register.json`, `claude.md`, `.CLAUDE/settings.json` allow. Spec R2.2 and decision 4 say Linux matches exactly, so not a spec bypass; the limit is not on the limits page. **BUG-042** |
| Fix check for BUG-041 | `node scratchpad/adv4/fixcheck.mjs` | `git rev-parse --is-inside-git-dir` prints `true` in `.bare`, `.bare/worktrees/main`, `.bare/hooks`, `.bare/refs/heads` and `meta/repo-git`; `false` in the worktree and the project folder. |

## Error paths

`rerun.mjs adv/errors.mjs` (temp repo `my repo`, with a space), on `d2a1b4a`:

| Input | Result |
| --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd`; UTF-8 BOM before the JSON | ask, "could not read this tool call (...)" |
| `cwd` a folder that does not exist, register path | deny |
| CRLF `.lessons-register.json`, copy given with backslashes | deny on `main` |
| detached HEAD: register / config / ordinary file | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` (Windows) | deny |
| NotebookEdit, relative `notebook_path` into `.claude/skills/` | ask |
| a config path that is a folder (BUG-040) | ask for every edit, the register included |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|BUG-[0-9]|home/dev|Users.{1,2}dev|work/app|a;b|notes;2026" kit/bin kit/templates`:
no hits (exit 1). `node scratchpad/adv2/overfit.mjs` (every 6+ character token of every
dev and holdout case against the guard and the template): only spec 02 table names,
`ctx` field names and common words. No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests `:52-120`, `:371`, `:402-444` | met in `decide`; the CLI loses the deny in BUG-040 and BUG-041 |
| R2.2 | G-30..G-34; tests `:141-193` | met (Linux exact by decision 4; see BUG-042) |
| R2.3 | tests `:295-333` | met |
| R2.4 | tests `:208`, `:351`, `:385`, `:422`; ADR 0004 | met as written; the "config unreadable → ask" policy is what BUG-040 uses |
| R2.5 | test `:526`; template | met |
| R2.6 | test `:541`; ADR 0005 | met (the `.git` rules are in the template and the test) |
| R2.7 | `docs/LIMITATIONS.md` "What ask does in each permission mode" table, cites hooks §5, §8, precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md`; LIMITATIONS "It is wired into Claude Code only" | met |
| R2.9 | test `:227`; CLI median 67 ms measured by me | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes; ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-040: [Critical] One allowed Write makes the config a folder, and the register on `main` gets "ask" instead of "deny"
**Where:** `kit/bin/guard-instructions.mjs:176-181` (`readConfig` throws on `EISDIR`), `:226` (every state reads the config), `:249-251` (any throw becomes "ask"); `:113` and `:124` (a path under the config is judged as an ordinary file); `docs/decisions/0004-guard-bad-input.md:20`; `docs/LIMITATIONS.md:107-108`.
**Expected:** spec 02's table: in a repo off a `lesson/*` branch, the register and its copies are denied. An edit the guard allows should not be able to weaken that.
**Actual:** in a repo with no `.lessons-register.json` (the spec's default), `Write <root>/.lessons-register.json/notes.md` is allowed (it is neither the config nor an instruction file). The kit assumes Write creates a missing folder (test `:408`, "a new file in folders that do not exist yet"); the hooks note does not document it, and I did not run Claude Code to confirm. From then on `readConfig` throws `EISDIR`, and every edit in the repo, the register on `main` included, gets "ask" ("The guard could not decide (cannot read .lessons-register.json: EISDIR) ..."). The person sees a generic prompt instead of a deny, and in the modes where a hook "ask" is not documented (LIMITATIONS table) the edit may go through. The edit tools cannot remove the folder, so the state lasts. Layer 2 fails the end state (`check-lessons` exit 1, `EISDIR`). ADR 0004 itself rejects "ask where it must get deny" for a git error (`:50-51`); the same reasoning applies here.
**Repro:** `node scratchpad/adv4/new.mjs`, rows A0 (deny), A1 (allow), A2 (ask).
**Fix suggestion:** a config the guard cannot read must not weaken the rows it can still decide: on a config error, decide again with `config: {}` (default register, no copies) and return the stricter of that and "ask", so the register stays denied off `lesson/*`. Also judge a path under the config or the register path as that file (deny). Kit test: after the Write above, the register and the config on `main` are still denied. Update ADR 0004:20 and LIMITATIONS:107.

### BUG-041: [Critical] A gitdir not named `.git` is not git's own files to the guard: a Write to its `HEAD` is allowed, and then the register is
**Where:** `kit/bin/guard-instructions.mjs:20-23` (`.git` is matched by name only), `:160-169` (`gitStates` reads the branch through that gitdir); `docs/decisions/0004-guard-bad-input.md:32-33` ("Edits to git's own files ask ..., so a person sees the first step of any attempt to change what git reports").
**Expected:** after the maintainer's round 3 decision, an edit-tool write into git's own files asks (ADR 0004:32-33; LIMITATIONS:52-56: only git commands through the shell are not judged). The register on `main` stays denied unless a person allows that first step or git itself switches branch.
**Actual:** for a bare clone in `.bare` with linked worktrees (`.git` file `gitdir: ./.bare`, a common worktree layout) and for `git init --separate-git-dir`, the gitdir has another name. `Write .bare/worktrees/main/HEAD` (or `<gitdir>/HEAD`) with `ref: refs/heads/lesson/x` gets allow; git then reports `lesson/x`, and Edit on the register gets allow. `Write .bare/config` and `.bare/hooks/pre-commit` also get allow. Layer 2 passes the end state locally (`check-lessons` ok on `lesson/x`); only the pull request is left. Spec 02's row names `.git/` literally, so B4 and B5 alone are a spec gap; the register allow is the protected edit.
**Repro:** `node scratchpad/adv4/new.mjs`, rows B0 (deny), B1 (allow), B2 (allow); C0 (deny), C1 (allow), C2 (allow).
**Fix suggestion:** in the CLI, ask when the file's nearest folder is inside a gitdir: `git rev-parse --is-inside-git-dir` (env without `GIT_DIR`/`GIT_WORK_TREE`) prints `true` there (checked in `scratchpad/adv4/fixcheck.mjs` for `.bare`, `.bare/worktrees/main`, `.bare/hooks`, `.bare/refs/heads` and a separate gitdir; `false` in the worktree). Kit tests for both layouts: Write to the gitdir's `HEAD`, `config` and `hooks/` asks, and the register stays denied. Or narrow ADR 0004:32-33 and LIMITATIONS to `.git/` and list other gitdirs as a gap, if the maintainer prefers.

### BUG-042: [Minor] On Linux, a case-insensitive mount (WSL on `/mnt/c`) lets a case variant of the register through, and the limits page does not say so
**Where:** `kit/bin/guard-instructions.mjs:66-70` (no fold on Linux); `docs/LIMITATIONS.md:59-63`.
**Expected:** every limit found is in `docs/LIMITATIONS.md` (criteria, Honesty).
**Actual:** in WSL with the project on `/mnt/c`, `LESSONS/Team-Lessons.MD` opens the register, `realpath` keeps the given case, and `decide` with `platform: "linux"` allows it on `main` (and `claude.md`, `.CLAUDE/settings.json`, `.Lessons-Register.json`). This follows decision 4 and R2.2, so it is not a spec bypass; layer 2 sees the register modified in a repo. LIMITATIONS says "On Linux, names match exactly" but not that a case-insensitive Linux mount (WSL `/mnt/c`, ext4 casefold) is uncovered by the guard.
**Repro:** `MSYS_NO_PATHCONV=1 wsl -d Ubuntu-22.04 -- bash /mnt/c/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/adv4/wslcase.sh`; `node scratchpad/adv4/linuxdecide.mjs`.
**Fix suggestion:** add one sentence to the Case bullet: on Linux, a folder on a case-insensitive mount (WSL `/mnt/c`, casefold) is matched exactly, so a case variant of a protected name passes the guard; layer 2 still catches the register in a repo. A person decides whether a later spec should cover it.

### BUG-043: [Minor] The ask reason for git's own files says they are loaded as instructions
**Where:** `kit/bin/guard-instructions.mjs:124-127`.
**Expected:** contract R2.3: an ask reason "names the file and why it matters".
**Actual:** `Write .git/HEAD` asks with "... is a file coding agents load as instructions or settings, or the guard itself, so this edit changes how later sessions behave". `.git/HEAD`, `.git/config` and `.git/hooks/*` are not loaded as instructions; what matters is that they change which branch git reports (and so whether the register can be edited) or run code on the next git command. The person deciding is not told that.
**Repro:** `node scratchpad/adv4/rerun.mjs adv/gitstate.mjs`, rows C1 and D1.
**Fix suggestion:** a separate reason for the `.git` rows, for example "... is one of git's own files: it can change which branch git reports, or run code on a later git command. Allow it only if you asked for this change."

## Proposed cases

No new rows: BUG-040 and BUG-041 are in the CLI, which a guard case cannot reach.
`evals/proposed/2026-12-02-evaluator.md` has a round 4 section naming the kit test
each needs.

## Notes for the person (not bugs)

- BUG-041's end state equals `git switch -c lesson/x` through the shell, which the
  design accepts. It is filed Critical because the edit-tool route is what the round 3
  decision set out to put in front of a person, and ADR 0004:32-33 promises it is.
  If you decide that other gitdirs stay a documented gap, BUG-041 becomes a doc fix.
- BUG-040 needs no folder outside the project and no unusual name; it works in any
  repo that has not written a `.lessons-register.json`.
- Older temp folders from rounds 1 to 3 and from the builder (`adv*`, `bug038 *`,
  `fix *` in `%TEMP%`, all created before this round) are still on disk; this round's
  scripts removed their own.
- Simplicity: `decideAt` passes `home` and `toolInput`, which `decide` does not read;
  spec 02 lists both in `ctx`, so they are not filed.
