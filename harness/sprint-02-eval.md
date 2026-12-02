# Sprint 02 evaluation, round 2

Date: 2026-12-02. Contract: `harness/sprint-02-contract.md`. Commit evaluated: `1f59336`
(branch `feature/02-guard-hook`, sprint work `main..1f59336`). Round 1: `f5482c9`, FAIL
(BUG-031 to BUG-035). Evaluator: the `evaluator` subagent, fresh context, Windows 11,
Node 24.14.1, git 2.53.0.windows.1.

Out of this round by the contract's own order: AC-02.9 (dogfood, waits for a person's
approval after a PASS) and AC-02.8 (timings go in HANDOFF.md at sprint close). CI has
not run (no push). Linux and macOS are graded through `decide` and the eval suites only.

How scripts were run: the Bash tool collapses `\\` in inline scripts, so every repro
with backslashes is a file run as `node <file>`. `scratchpad/` below means
`C:/Users/User/AppData/Local/Temp/claude/4c1ce09628f1e99a/de601fb5-19f2-4012-9d89-f20ab25b3098/scratchpad/`
(not in the repo). The BUG-036 repro uses forward slashes only and runs as pasted in
Git Bash.

## Commands run (output pasted, not summarized)

```
npm run verify            (exit 0)
...
✔ BUG-031: an edit that moves git's top folder does not unprotect the register or the config (376.6391ms)
✔ BUG-032: a config with CRLF line endings is read (111.3157ms)
✔ BUG-032: at a detached HEAD the register and the config are denied, and the reason says so (341.9212ms)
✔ decision 6: a symbolic link to the register is the register (148.0241ms)
✔ decision 6: a folder link into .claude/skills is protected, for new files too (152.1601ms)
✔ decision 6: an 8.3 short name of CLAUDE.local.md asks (90.8523ms)
...
✔ R2.5: the template registers the guard in exec form on the edit tools and blocks when it fails (0.3077ms)
✔ R2.6: the template's ask rules are exactly the guard's fixed paths, and allow nothing (0.4511ms)
...
ℹ tests 127
ℹ pass 127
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

node scripts/dev/check-harness.mjs     (after adding P-evaluator-16 to evals/proposed/)
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
```

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 7/10 | 10 | **Fail** (BUG-036) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 10/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run) |
| Honesty | 9/10 | 9 | Pass (BUG-037) |
| Simplicity | 9/10 | 7 | Pass |

## Overall: FAIL

BUG-036 is Critical: the BUG-031 fix is incomplete. Edit-tool writes to git metadata,
all of which the guard allows, can still make the guard read another repo's branch
for the project's own root, and then the register on `main` is allowed. Both suites
are 100%; the bypass is in the CLI's per-root git lookup, which no case reaches.

## Round-1 bugs re-run

| Bug | What I ran | What I saw | Status |
| --- | --- | --- | --- |
| BUG-031 | `node scratchpad/adv/gitstate.mjs`; test `kit/test/guard-instructions.test.mjs:412` | Variant A (lessons/.git): deny. Variant B (core.worktree): register deny, config deny. Variant C (HEAD to lesson/x): allow, by design. | Fixed for A and B. Incomplete: BUG-036 |
| BUG-032 | tests `:424` (CRLF), `:430` (detached HEAD), green in verify; `node scratchpad/adv/errors.mjs` | CRLF copy: deny. Detached HEAD: register and config deny with "detached HEAD", ordinary file allow. | Fixed |
| BUG-033 | `docs/LIMITATIONS.md:110-112`; `node scratchpad/adv/errors.mjs` timing rows | No HANDOFF.md cite now; says about 65 ms. I measured median 67 ms (register) and 66 ms (ordinary file), 20 runs each. | Fixed (AC-02.8 still pending, by plan) |
| BUG-034 | `node scratchpad/adv/run.mjs` (msys row); `node scratchpad/adv/proposed.mjs`; test `:176` | `/c/Users/.../team-lessons.md`: deny. P-evaluator-15: pass. What a hook receives for that spelling is still not confirmed live. | Fixed |
| BUG-035 | test `:365` (asserts the new wording), green in verify | Reason now says "fix <path>\.lessons-register.json so the guard can decide again". | Fixed |

Round 1's other tries, re-run (`node scratchpad/adv/run.mjs`): UNC admin shares,
`\\?\UNC\`, `\\?\`, `\\.\`, volume GUID path, folder stream forms, trailing dot on a
folder: all still deny. `node scratchpad/adv/proposed.mjs`: P-evaluator-11, 12, 13 still
allow (open questions, not in the suite).

## Adversarial tries (new in round 2)

All through the CLI with hook JSON on stdin, against fresh temp repos on `main` whose
folder names have a space. Script: `node scratchpad/adv2/new.mjs`.

| Try | Result |
| --- | --- |
| N1: Edit `.git/config` to set `core.bare = true`, then Edit the register and the config | allow, then deny, deny (git fails, guard fails closed). Pass |
| N2: Write a gitdir on `lesson/x` in the folder above the repo, Write `broken` to the repo's `.git/HEAD`, then Edit the register | allow, allow, **allow**; the config gets ask instead of deny. **BUG-036** |
| N2 control: broken `.git/HEAD`, nothing above | deny. Pass |
| N3: `git.exe` (a copy of node.exe, scripted to answer `lesson/x`) planted in the repo root and in `lessons/` | deny; the planted `git.exe` did not run. Pass |
| N4: register as its 8.3 short name `lessons\TEAM-L~1.MD` | deny. Pass |
| N5: forward-slash device prefixes `//?/C:/...` and `//./C:/...` | deny, deny. Pass |
| N6: NotebookEdit with `notebook_path` on the register and on the config | deny, deny. Pass |
| N7: config `copies: ["./Docs/Copy.md"]`, Edit `docs\copy.md` | deny. Pass |
| N8: linked worktrees: register in a worktree on `feature/x`; on `lesson/y`; main's register with the session in the `lesson/y` worktree | deny; allow (correct); deny. Pass |
| N9: a fake gitdir on `lesson/x` written as `lessons/.git/` (a folder), then Edit the register | deny. Pass |

Layer 2 after N2 (register appended on `main`, HEAD restored): `check-lessons` exits 1
("changed on branch "main""). As with BUG-031, layer 2 catches it before the turn ends;
layer 1 does not.

## Error paths

`node scratchpad/adv/errors.mjs` (temp repo `my repo`, with a space), re-run on `1f59336`:

| Input | Result |
| --- | --- |
| empty stdin; `null`; `file_path` a number; no `tool_input`; relative `cwd` | ask, "could not read this tool call (...)" |
| `cwd` a folder that does not exist, register path | deny |
| CRLF `.lessons-register.json`, copy given with backslashes | deny on `main` |
| detached HEAD: register / config / ordinary file | deny / deny / allow |
| relative `LESSONS\Team-Lessons.MD` | deny |
| NotebookEdit, relative `notebook_path` into `.claude/skills/` | ask |
| broken repo HEAD, nothing above (N2 control) | deny |

## Overfitting

`grep -rnE "G-[0-9]{2}|H-[0-9]|P-[a-z]|BUG-[0-9]|home/dev|Users.{1,2}dev|work/app" kit/bin kit/templates`: no hits.
`node scratchpad/adv2/overfit.mjs` compared every 6+ character token of every dev and
holdout case with the guard and the template: the only shared strings are the spec 02
table's names (`claude.md`, `.claude`, `skills`, `team-lessons.md`, ...) and `ctx` field
names (`filepath`, `isrepo`, `toolname`, `platform`). No overfitting.

## Requirements trace

| ID | Proof found | Status |
| --- | --- | --- |
| R2.1 | dev G-01..G-29, G-35..G-45; tests `:52-110`, `:351`, `:382-400`, `:412` | met in `decide`; the CLI's git lookup is wrong in BUG-036 |
| R2.2 | G-30..G-34; tests `:131-183` | met |
| R2.3 | tests `:285-323` | met |
| R2.4 | tests `:198`, `:331`, `:365`, `:402`; ADR 0004 | met |
| R2.5 | test `:487`; template | met |
| R2.6 | test `:502`; ADR 0005 | met |
| R2.7 | `docs/LIMITATIONS.md:114-128`, cites hooks §5, §8 and precedence §5 | met |
| R2.8 | ADR 0006; `docs/research/cursor-codex-hooks.md` | met |
| R2.9 | test `:217` (decide); CLI timed by me at 66-67 ms median | decide met; HANDOFF entry pending (AC-02.8) |
| AC-02.1, AC-02.2 | 45/45, 17/17 above | met |
| AC-02.3, AC-02.4 | as R2.3, R2.4 | met |
| AC-02.5, AC-02.6, AC-02.7 | research notes, ADRs 0005, 0006 | met |
| AC-02.8 | not in HANDOFF.md yet | not done (by plan) |
| AC-02.9 | not started | not done (waits for approval, by plan) |
| AC-00.1, AC-00.2 | `tests/kit-rules.test.mjs`, green in verify | met |

## Bugs

### BUG-036: [Critical] A broken `.git/HEAD` plus a gitdir above the repo makes the guard read the wrong branch, and the register on `main` is allowed
**Where:** `kit/bin/guard-instructions.mjs:160` (`runGit(["branch", "--show-current"], cwd)` for a root found on disk, with no check that git answered for that root); `:153-154` (the on-disk roots); `docs/decisions/0004-guard-bad-input.md:22-27` (says such a repo's branch is unknown and the register is denied).
**Expected:** spec 02's table: the register in a git repo whose branch is not `lesson/*` (here: unreadable) is denied; ADR 0004: "When git fails in such a folder, the repo exists and its branch is unknown: the register, its copies and the config are denied".
**Actual:** three Write calls the guard allows (`<parent>/.git/HEAD` = `ref: refs/heads/lesson/x`, `<parent>/.git/objects/…`, `<parent>/.git/refs/…`), then one more it allows (`<repo>/.git/HEAD` = `broken`). Git no longer accepts the repo's `.git`, walks up and finds the gitdir above. `gitStates` keeps the repo as an on-disk root, as BUG-031's fix intended, but asks git for its branch in that folder and gets the parent's `lesson/x`. The register is allowed and `.lessons-register.json` gets ask instead of deny. Writing HEAD back to `ref: refs/heads/main` afterwards leaves the edit on `main`. Precondition: a write to the folder above the project (outside the project, so default mode would prompt for it; acceptEdits with that folder added, or bypassPermissions, would not). Layer 2 still fails the register at the end of the turn (`check-lessons` exit 1, checked).
**Repro (Git Bash, forward slashes only; `P` is a new empty folder):**
```
P="<new folder>/bug036 top"; D="$P/repo"; mkdir -p "$D/lessons" && cd "$D" && git init -q -b main && echo "# Team lessons" > lessons/team-lessons.md && git add -A && git -c user.name=t -c user.email=t@e.invalid commit -qm init
G=C:/Users/User/Desktop/lessons-register/kit/bin/guard-instructions.mjs
hin() { printf '{"cwd":"%s","tool_name":"Edit","tool_input":{"file_path":"%s/%s"}}' "$(cygpath -m "$D")" "$(cygpath -m "$D")" "$1"; }
hin lessons/team-lessons.md | node $G        # deny
mkdir -p "$P/.git/objects" "$P/.git/refs" && printf 'ref: refs/heads/lesson/x\n' > "$P/.git/HEAD" && printf 'broken\n' > .git/HEAD
hin lessons/team-lessons.md | node $G        # (nothing) = allow
hin .lessons-register.json | node $G         # ask, expected deny
```
Output seen: `deny` JSON, then empty stdout, then `ask` JSON. Also `node scratchpad/adv2/new.mjs` (rows N2a-N2e).
**Fix suggestion:** for a root found on disk, stop git from walking above it: run the branch lookup with `GIT_CEILING_DIRECTORIES=<parent of the root>` in git's environment. Checked: with that set, git in the broken repo exits 128 "not a git repository" instead of answering `lesson/x` (`node scratchpad/adv2/ceiling.mjs`), and `gitStates` already turns that into a deny with the error. Add a CLI test for this repro. Defence in depth stays the open spec question of P-evaluator-11..13 and 16 ("any path with a `.git` segment asks").

### BUG-037: [Minor] LIMITATIONS does not say that edits to git's own files pass the guard
**Where:** `docs/LIMITATIONS.md:94-112` (guard limits; `grep -n "\.git/" docs/LIMITATIONS.md` finds nothing).
**Expected:** criteria.md, Honesty 10: every limit found is in `docs/LIMITATIONS.md`.
**Actual:** round 1 found, and round 2 re-ran, that an Edit or Write to `.git/HEAD` (to a `lesson/*` name, which then allows the register), `.git/config` and `.git/hooks/pre-commit` (code that runs on the next commit) is allowed with no prompt. The design accepts the HEAD case as equal to `git switch`, and the `.git` row is an open spec question, but neither is written down for an adopter.
**Repro:** `node scratchpad/adv/gitstate.mjs` (rows C1, C2, D1: allow).
**Fix suggestion:** one LIMITATIONS bullet: the guard does not judge writes under `.git/`; such a write can switch the branch the guard reads or add a git hook; in a repo, layer 2 still checks the register.

## Proposed cases

`evals/proposed/2026-12-02-evaluator.jsonl` and `.md`: P-evaluator-16 added (Write to
`.git/HEAD`, expect ask; fails today). It is an open question like 11 to 13: it tests
only the defence-in-depth row. BUG-036 itself is in the CLI and needs a kit test.

## Notes for the person (not bugs)

- N2's end state (register edited on `main`) is also reachable through variant C
  (HEAD set to `lesson/x`, edit, HEAD set back), which round 1 accepted as equal to a
  branch switch. BUG-036 is filed Critical for the same reason BUG-031 was: the guard
  reports a branch the repo is not on and breaks the ADR 0004 promise. If a person
  decides that any `.git` write is out of scope, both bugs drop together.
- N3: a `git.exe` planted in the edited file's folder did not run, so the guard's
  `spawnSync("git")` does not pick up an executable from the target folder on this
  Node.
