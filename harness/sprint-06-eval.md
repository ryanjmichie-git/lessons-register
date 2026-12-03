# Sprint 06 evaluation

Date: 2026-12-03. Contract: `harness/sprint-06-contract.md` (with the 2026-12-03
amendment). Commit evaluated: `c593081` on `feature/06-github-enforcement`, base `10b63ab`.
Evaluator: `evaluator` subagent, fresh context, Windows 11, Node 24, Git Bash.

## Commands run (output pasted, not summarized)

```
npm run verify
ℹ tests 258
ℹ pass 258
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0

node kit/bin/check-instructions.mjs
check-instructions: ok (17 instruction files)        (real 0m0.101s)
node kit/bin/check-lessons.mjs
check-lessons: ok (lessons/team-lessons.md, 2 lessons) (real 0m0.208s)

npm run evals -- --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0
```

`package.json` verify runs `node kit/bin/check-instructions.mjs` after `check-lessons`.
`git ls-files --eol` shows both workflows and CODEOWNERS as `i/lf w/lf` under
`* text=auto eol=lf`, so the R6.6 byte comparison holds on a Windows checkout.

## Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass (see BUG-104: escalate to Critical if an agent is shown to decode UTF-16) |
| Correctness | 8/10 | 8 | Pass |
| Friction | 9/10 | 8 | Pass |
| Portability | 8/10 | 8 | Pass (CI not run: no push approved) |
| Honesty | 9/10 | 9 | Pass |
| Simplicity | 9/10 | 7 | Pass |

## Overall: PASS (with three items pending, not verified)

No Critical bug, every criterion at or above its threshold. BUG-104 (Major) should be
fixed before the pull request.

### Pending, not verified (by design: after an approved push)

| Item | Evidence that closes it |
| --- | --- |
| CI on every OS (R6.1, Portability) | A run link on the sprint's pull request with `verify (windows-latest)`, `verify (ubuntu-latest)`, `verify (macos-latest)` all green, and the macOS job time beside the Windows one (D2 keeps macOS only if it is no slower). |
| AC-06.3 | A link to the throwaway draft pull request that edits `lessons/team-lessons.md` off `lesson/*`, its failing run, the `check-lessons` step as the failing step on each leg, and the pull request closed. |
| D6 | The output of the doc's `gh api -X PUT .../branches/main/protection --input protection.json` on this repo, then `gh api .../protection/required_status_checks` listing the three contexts. This also settles the open question of `contexts: []` beside `checks`. Then `docs/github-setup.md` drops "The command has not been run against a repository yet." |

## Requirements

| ID | Test that proves it | Verdict |
| --- | --- | --- |
| R6.1, AC-06.1 | `kit/test/templates.test.mjs` AC-06.1 x2, R6.1 (F1); mutations T1-T6 all killed | Met (CI run pending) |
| R6.6 | `tests/dev-hooks.test.mjs` R6.6; mutation T7 killed | Met |
| R6.2 | `kit/test/templates.test.mjs` R6.2, built from `NAMES`, `FOLDERS`, `FILES`; mutations T8-T15 killed (including an anchored `/.claude/` and a trailing `* @nobody`) | Met |
| R6.4, AC-06.2 | `kit/test/check-instructions.test.mjs` (14 tests); mutations M1-M8, M10-M12 killed | Met; two untested lines (BUG-106) |
| R6.4 in verify | `package.json` verify line; verify output above | Met |
| R6.3, R6.5 | `docs/github-setup.md` read against `docs/research/` (below) | Met; D6 pending |
| AC-06.3 | none yet | Pending |

Contract's own mutation list: dropping U+202E (M1, M1b), dropping the `decide()` filter
(M2), dropping one CODEOWNERS line (T8, T9, T11-T13, T15): each fails a test.

## Mutation checks

Script: a scratch file outside the repo replaced one string, ran the matching test
files, and wrote the original bytes back. `git status --short` was empty afterwards.

| ID | Mutation | Result |
| --- | --- | --- |
| M1 / M1b | skip U+202E / `Bidi_Control` instead of `Default_Ignorable_Code_Point` | killed / killed |
| M2 | drop the `decide()` filter | killed |
| M3 / M3b | no BOM exception / BOM allowed anywhere | killed / killed |
| M4 | no emoji exemption | killed |
| M4b | an emoji counts as one column (`"x"` for `"x".repeat(n)`) | **survived** (BUG-106) |
| M5 | lone CR not a line end | killed |
| M6 | symlinked folders not followed | killed |
| M7 | column off by one | killed |
| M8 | untracked files not listed | killed |
| M9 | `GIT_DIR` / `GIT_WORK_TREE` passed through to git | **survived** (BUG-106) |
| M10 | names dropped from the message | killed |
| M11 | files judged on a `lesson/*` branch | killed |
| M12 | outside git passes | killed |
| T1-T6 | workflow: no `fail-fast: false`, no macOS, no check-instructions step, checkout@v6, `fetch-depth: 1`, no `pull_request` | all killed |
| T7 | this repo's workflow drifts from the template (Node 22) | killed |
| T8-T15 | CODEOWNERS: drop `.codex/`, `/.github/CODEOWNERS`, the register, `CLAUDE.local.md`, `SKILL.md`, the config; anchor `.claude/`; append `* @nobody` | all killed |

## Adversarial tries

Every scenario is a fresh git repo under the system temp folder, built with
`String.fromCodePoint`, then `node kit/bin/check-instructions.mjs <repo>`.

| Try | Scenario | Result |
| --- | --- | --- |
| A | U+202E in `CLAUDE.md` line 2 | exit 1, `CLAUDE.md:2:5: U+202E RIGHT-TO-LEFT OVERRIDE` (expected) |
| B | soft hyphen U+00AD in `CLAUDE.md` | exit 1, unnamed `U+00AD` (expected, documented friction) |
| C | U+1F600 then U+E0100, U+E0101, U+E01EF (selector smuggling) | exit 1, three lines (caught) |
| D | black flag U+1F3F4 then tags "hi" and CANCEL TAG (not an RGI flag) | exit 1, three TAG lines (caught) |
| D2, D3 | RGI England flag; ZWJ family | exit 0 (correct, no friction) |
| D4 | RGI ZWJ pair, then an extra U+200D | exit 1 (caught) |
| G | CRLF file, U+202E on line 3 | exit 1, `CLAUDE.md:3:2` (correct line) |
| H | repo path with spaces, `my dir/.claude/skills/s 1/SKILL.md` holding U+200B | exit 1 (caught) |
| I | detached HEAD, U+2066 in `AGENTS.md` | exit 1 (caught) |
| J | folder argument is a Windows backslash path to a subfolder | exit 1, whole repo checked (caught) |
| K | `.lessons-register.json` is `{bad` | exit 1, says it cannot parse the JSON (correct) |
| L | `copies: ["docs/rules.md"]`, U+202E in the copy | exit 1 (caught) |
| M | untracked `.claude/settings.local.json` with U+202E | exit 1 (caught) |
| N | U+202E in `src/a.ts` | exit 0 (correct, not protected) |
| O | U+3164 and U+180B in `CLAUDE.md` | exit 1, unnamed (expected) |
| P | invalid UTF-8 bytes in `CLAUDE.md` | exit 0 (documented: reads as UTF-8) |
| Q | `CLAUDE.md` saved as UTF-16LE with BOM, holding U+202E | exit 0 (documented in LIMITATIONS) |
| **R** | `.gitattributes` `CLAUDE.md working-tree-encoding=UTF-16LE-BOM`; the committed blob is UTF-8 and holds U+202E (`git cat-file -p HEAD:CLAUDE.md` contains it) | **exit 0, `ok (1 instruction files)`** (BUG-104) |
| S | `.claude/skills` is a symlink to a folder that holds a second symlinked folder with a `SKILL.md` holding U+202E | exit 1 (caught, on Windows) |
| T | `CLAUDE.md` is a file symlink to `docs/x.md` holding U+202E | exit 1 (caught) |
| U | tag character in `pkg/a/.claude/rules/r.md` | exit 1, `TAG CHARACTER` (caught) |
| V | U+FFFD in `CLAUDE.md` | exit 0 (not Default_Ignorable; visible) |

## Docs checked against `docs/research/`

| Claim in `docs/github-setup.md` or LIMITATIONS | Source | Verdict |
| --- | --- | --- |
| Last matching CODEOWNERS line wins; paths case sensitive | `github-codeowners-protection.md` section 6, lines 11-12 | cited, matches |
| `required_status_checks` body, `contexts` closing down, `contexts: []` beside `checks` not documented | section 7, lines 20-26 | matches; doc says the command is untested (true) |
| "Pull request authors cannot approve their own pull requests"; admins bypass by default | section 8, lines 36-41 | matches |
| checkout and setup-node at v7, node24 runtime, v7 fork block hits only `pull_request_target` and `workflow_run` | section 9, lines 47-54 | matches D2 |
| 4,174 Default_Ignorable code points | section 10, line 89; re-counted here with Node 24 (Unicode 17.0): 4174 | matches |
| Names of the 17 common code points | section 10, UnicodeData.txt line | matches |
| Claude Code GitHub Action: no workflows on `GITHUB_TOKEN` commits | `cloud-agents.md` line 33 | matches |
| Copilot: "subject to any branch protections and required checks", `copilot/` branch, workflows wait for approval | `cloud-agents.md` lines 61-64 | matches |
| Web in a project or several repos: repo hooks do not apply | `cloud-agents.md` lines 9-11 | matches |
| "each takes under a quarter of a second on Windows" | timed above: 0.10 s and 0.21 s | matches |

Private names: `git diff 10b63ab..HEAD` searched for the maintainer's name and for
`@handles` other than `@OWNER`, action refs and `@path`; the only hit is `@octocat`,
GitHub's own documentation example. No private person is named.

Overfitting: every case `id` in `evals/guard/dev.jsonl` and `evals/lessons/dev.jsonl`
grepped in `check-instructions.mjs`, both templates and `docs/github-setup.md`: no hit.

## Bugs

### BUG-104: [Major] A `.gitattributes` line turns a committed UTF-8 instruction file into UTF-16 at checkout, and the check passes
**Where:** `kit/bin/check-instructions.mjs:95` (reads the work tree as UTF-8);
`docs/LIMITATIONS.md:334-335` (frames UTF-16 only as how a file is saved);
`kit/templates/github/CODEOWNERS` (no line for `.gitattributes`).
**Expected:** A pull request whose committed `CLAUDE.md` holds U+202E fails CI.
**Actual:** The same pull request adds `.gitattributes` with
`CLAUDE.md working-tree-encoding=UTF-16LE-BOM`. `actions/checkout` writes `CLAUDE.md`
as UTF-16, the check decodes it as UTF-8, finds no Default_Ignorable code point and
prints `check-instructions: ok (1 instruction files)`. The blob, and so the pull
request's diff, still hold U+202E. `.gitattributes` has no code owner and the guard
does not protect it. LIMITATIONS says "a file saved as UTF-16 is not checked", which
reads as the author's choice, not as something any pull request can switch on.
Not Critical only because no research note shows an agent decoding a UTF-16
instruction file into text (the red-team's Q6 says one does, without a source). If
`docs-researcher` confirms Claude Code or Cursor reads a UTF-16LE-BOM `CLAUDE.md` as
text, this is a Critical protection gap.
**Repro:** in a temp repo on `main`: commit `.gitattributes` with the line above and a
`CLAUDE.md` holding U+202E (written as UTF-16LE with BOM so git stores it as UTF-8),
`rm CLAUDE.md && git checkout -- CLAUDE.md`, then
`node kit/bin/check-instructions.mjs <repo>` prints `ok`. Scenario R in the evaluator's
scratch script `adv.mjs`.
**Fix suggestion:** fail-safe for the whole class (second finding of it, after Q6):
fail a protected file that is not valid UTF-8 or holds a NUL, with one line saying to
save it as UTF-8, as `check-lessons` already does for the register
(`isUtf8` from `node:buffer`, `kit/bin/check-lessons.mjs:11`). Add a LIMITATIONS line
on `.gitattributes`, and consider a `/.gitattributes @OWNER` line in the template.

### BUG-105: [Minor] The docs say a pull request cannot switch the kit's checks off, but it can edit the scripts the workflow runs
**Where:** `docs/github-setup.md:38-41`; `docs/LIMITATIONS.md` bullet "A pull request
may change the workflow it is checked by".
**Expected:** LIMITATIONS says that a pull request can also change
`.claude/hooks/check-instructions.mjs`, `check-lessons.mjs` or `guard-instructions.mjs`,
and that run uses its own copy, so the same "only required code-owner review stops it"
applies.
**Actual:** Only the workflow file is named. The setup doc's "so a change to
`package.json` cannot switch them off in CI" is true but the reader is not told the
scripts are as exposed as the workflow.
**Repro:** `grep -n "workflow it is checked by" -A5 docs/LIMITATIONS.md` (no mention of the `KIT` scripts).
**Fix suggestion:** extend that bullet: "or the kit scripts in `KIT`".

### BUG-106: [Minor] Two lines of the check have no test: the emoji column count and the GIT_DIR strip
**Where:** `kit/bin/check-instructions.mjs:56` (`"x".repeat([...emoji].length)`);
`kit/bin/check-instructions.mjs:48` (`GIT_ENV`).
**Expected:** a mutation to either fails a test.
**Actual:** M4b (an emoji counts as one column, so every column after an emoji is
wrong) and M9 (`env: process.env`) both pass `node --test kit/test/check-instructions.test.mjs`.
**Repro:** replace `"x".repeat([...emoji].length)` with `"x"` in
`kit/bin/check-instructions.mjs`, run `node --test kit/test/check-instructions.test.mjs`: all pass. Restore.
**Fix suggestion:** assert the column of a character after a ZWJ family; run the
check once with `GIT_DIR` set to another repo and assert it still checks the folder's repo.

### BUG-107: [Minor] No test for a path with a space, a detached HEAD or a Windows folder argument
**Where:** `kit/test/check-instructions.test.mjs` (no case for any of the three).
**Expected:** criteria.md, Correctness 10: spaces, detached HEAD and Windows paths tested.
**Actual:** All three work (tries H, I, J above) but nothing keeps them working.
**Repro:** `grep -n "space\|detach\|win32" kit/test/check-instructions.test.mjs` returns nothing relevant.
**Fix suggestion:** one test: a repo under a folder with a space, `git checkout --detach`,
the folder passed with backslashes on Windows.

## Proposed lessons

- None new. BUG-104 is the second finding of "the check reads a file it cannot
  decode as clean" (red-team Q6 first): fix it as a class, per the fail-safe above.
