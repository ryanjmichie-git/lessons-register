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

---

## Round 2 (scoped): `git diff ce6c109..HEAD` (8d8603f, 32f9515)

### Verdict: FAIL (one Critical: a false claim in LIMITATIONS, BUG-108)

The fix closes BUG-104 as reported and the mutation test proves it, but the new
LIMITATIONS line overstates it: a `working-tree-encoding` of `UTF-16LE` or `UTF-16BE`
(no BOM) gives bytes that `isUtf8` accepts, and the check passes. Per
`evals/criteria.md` "Severity", a false claim is Critical.

### Scores that changed

| Criterion | Round 1 | Round 2 | Threshold | Why |
| --- | --- | --- | --- | --- |
| Honesty | 9 | 7 | 9 | `docs/LIMITATIONS.md:336-337` says a `working-tree-encoding` UTF-16 checkout fails; scenario B below exits 0 (BUG-108) |
| Friction | 9 | 9 | 8 | Binary files in protected folders now fail (scenario M), stated in `docs/LIMITATIONS.md:338-340` and `docs/github-setup.md:66-68`; message says what to do |

Protection stays 10 under round 1's rule for this class (escalate only if an agent
is shown to decode UTF-16): Claude Code's Read tool, given a UTF-16LE no-BOM file,
decodes it as UTF-8 with NULs and says so, so a hidden U+202E shows up as a visible
`. ` (tested on a probe file in the session scratchpad). Not tested: Cursor, Codex, or
VS Code's own UTF-16 guess on zero-byte patterns. Other scores unchanged.

### Evidence

- `npm run verify`: tests 260, pass 260, fail 0; guard/dev 68/68, lessons/dev 17/17, critical 0.
- `npm run evals -- --split holdout --quiet`: guard/holdout 17/17, lessons/holdout 7/7, critical 0.
- Mutation: `kit/bin/check-instructions.mjs:73` `if (!isUtf8(bytes))` -> `if (false)`;
  `node --test --test-reporter=tap kit/test/check-instructions.test.mjs` -> `not ok 14`,
  `not ok 15` (both BUG-104 tests), pass 14 fail 2. File restored from a byte copy
  (`cmp` equal), `git status --porcelain` empty.

### Adversarial tries (git 2.53.0.windows.1; temp repos under the system temp folder, with a space in the path)

| # | Scenario | isUtf8 | Result |
| --- | --- | --- | --- |
| A | BUG-104 repro: UTF-8 `CLAUDE.md` with U+202E committed, `working-tree-encoding=UTF-16LE-BOM`, re-checkout | false | exit 1, `CLAUDE.md: not UTF-8 text` (fixed) |
| **B** | same, `working-tree-encoding=UTF-16LE` (no BOM), ASCII text + U+202E | true | **exit 0, `ok (1 instruction files)`** (BUG-108) |
| **C** | same, `working-tree-encoding=UTF-16BE`, ASCII + U+200B | true | **exit 0** (BUG-108) |
| D | same, `working-tree-encoding=UTF-16` (git writes a BOM) | false | exit 1 |
| E | raw UTF-16LE file, no BOM, ASCII + U+202E | true | exit 0 (BUG-108) |
| F | UTF-8 BOM then UTF-16LE bytes | true | exit 0 (BUG-108; a reader honouring the BOM sees NULs, not U+202E) |
| G | UTF-32LE, no BOM | true | exit 0 (BUG-108) |
| H | overlong 4-byte U+202E | false | exit 1 |
| I | CESU-8 surrogate pair for U+E0041 | false | exit 1 |
| J | lone surrogate `ED A0 80` | false | exit 1 |
| K | NUL byte inside UTF-8 text | true | exit 0 (BUG-108 fix would catch it) |
| L | control: real UTF-8 U+202E | true | exit 1, `1:4: U+202E` |
| M | PNG under `.claude/skills/x/` | false | exit 1, names the file (documented friction) |
| N | C1 control U+009B (CSI) | true | exit 0 (not Default_Ignorable; out of the spec's scope, as round 1 scenario V) |

### BUG-108: [Critical] UTF-16 or UTF-32 without a BOM is valid UTF-8 byte-wise, so the "must be UTF-8" rule passes it; LIMITATIONS says it fails
**Where:** `kit/bin/check-instructions.mjs:73` (`isUtf8` only); `docs/LIMITATIONS.md:336-337`
("one a `.gitattributes` `working-tree-encoding` checks out as UTF-16, fails");
`docs/github-setup.md:66-67`.
**Expected:** a protected file checked out as UTF-16 by `.gitattributes` fails, as the docs say.
**Actual:** with `working-tree-encoding=UTF-16LE` (or `UTF-16BE`) and a file whose text is
ASCII plus BMP hidden characters, every byte is below 0x80, `isUtf8` is true, the
decoded text holds `#\0 \0R\0...` and no Default_Ignorable code point: exit 0. The
committed blob holds U+202E (`git cat-file -p HEAD:CLAUDE.md`).
**Repro:** in a temp repo, commit `CLAUDE.md` = `# Rules` + U+202E + ` do x\n` (UTF-8),
write `.gitattributes` = `CLAUDE.md working-tree-encoding=UTF-16LE`, delete and
`git checkout -- CLAUDE.md`, then `node kit/bin/check-instructions.mjs <repo>` -> `check-instructions: ok (1 instruction files)`, exit 0.
**Fix:** keep the class closed, fail-safe: also fail a protected file that holds a NUL
byte (`bytes.includes(0)`): no instruction file has one, and any UTF-16/32 text with
one ASCII character has one. Belt and braces for the git vector: fail a protected file
for which `git check-attr working-tree-encoding` is set. Residual to put in LIMITATIONS
if kept: UTF-16 text with no ASCII at all (no space, no newline) can still pass.
Then add scenarios B, C, E, G, K as tests next to the two BUG-104 tests, and fix
`LIMITATIONS.md:336-337` to say exactly what fails.

### Proposed lessons

- "Not valid UTF-8" is not "UTF-8 text": ASCII in UTF-16 without a BOM is valid UTF-8.
  A fail-safe encoding rule also rejects NUL bytes. Source: `harness/sprint-06-eval.md`, BUG-108.

## Round 3 (scoped)

Scope: `git diff c2ff399..HEAD` (`135129d`, `a7c61bc`, `4a6d26f`). Scenarios built by a
script in the session scratchpad, each in a fresh git repo under the system temp folder
(folder name with a space), `core.autocrlf=false`.

### Verdict: FAIL (one Critical: the new LIMITATIONS and setup-doc lines are false again, BUG-109)

BUG-108's repro and all five round 2 dodges now fail, both new rules survive a
mutation, verify and holdout are green. But "holds a NUL byte" is not true of all
UTF-16: text whose every UTF-16 code unit has both bytes in 0x20-0x7E (CJK and
punctuation, one line) has no NUL, is valid UTF-8, and passes. A `.gitattributes`
`working-tree-encoding=UTF-16LE` (or `UTF-16BE`, or `UTF-7`) then commits a blob that
holds U+202E while CI's checkout passes. Process note: `a7c61bc` was committed with
verify red (262/263, the AC-00.2 import rule read a `Buffer.from("...")` string in the
new test as an import); `4a6d26f` fixed the test. Per CLAUDE.md "a turn cannot end red".

### Scores that changed

| Criterion | Round 2 | Round 3 | Threshold | Why |
| --- | --- | --- | --- | --- |
| Honesty | 7 | 7 | 9 | BUG-108 claim fixed for ASCII text; the new claim "UTF-16 ... with or without a BOM" (`docs/LIMITATIONS.md:336-338`) and "holding a NUL byte, as UTF-16 does" (`docs/github-setup.md:69-70`) are false for NUL-free UTF-16 (BUG-109) |
| Friction | 9 | 9 | 8 | Control rule: form feed and ESC now fail, stated in both docs; tab, CRLF and lone CR pass; no tracked file in this repo holds a C0/C1 control (`git ls-files -z \| xargs -0 grep -lP '[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]'` empty); `node kit/bin/check-instructions.mjs .` ok (17 files) |

Protection stays 10 under the round 1 rule for this class: the working-tree file is
ASCII junk (`-NW[. ,{]Nek`), and an agent reading it as UTF-8 sees no hidden character.
The hidden U+202E reaches only blob readers (`git show`, `git diff`, GitHub's view).

### Scenarios

| # | Input | Exit | Verdict |
| --- | --- | --- | --- |
| A | BUG-108 repro: `CLAUDE.md working-tree-encoding=UTF-16LE`, ASCII + U+202E, rm, checkout | 1, not UTF-8 text | fixed |
| B | raw UTF-16BE no BOM, ASCII + U+200B | 1 | fixed |
| C | raw UTF-16LE no BOM, ASCII + U+202E | 1 | fixed |
| D | UTF-8 BOM + UTF-16LE | 1 | fixed |
| E | UTF-32LE | 1 | fixed |
| F | NUL inside UTF-8 | 1 | fixed |
| **G** | raw UTF-16LE no BOM of U+4E2D U+5B57 U+202E U+7B2C U+4E5D U+6B65 (no NUL byte) | **0, ok** | BUG-109 |
| **H** | G with `working-tree-encoding=UTF-16LE`, rm, checkout; blob holds U+202E | **0, ok** | BUG-109 |
| **I** | U+4E2D U+202E U+5B57 with `working-tree-encoding=UTF-16BE`, checkout; blob holds U+202E | **0, ok** | BUG-109 |
| J | `working-tree-encoding=UTF-7`, working tree `Run tests +IC4- first.`; blob holds U+202E | 0, ok | BUG-109 (not claimed in docs, same fix closes it) |
| K | U+000C, U+001B, U+007F, U+0085, U+009B, U+000B, U+0008 | 1 each, one line each | pass |
| L | tab; CRLF; lone CR | 0 | pass (no friction) |
| M | ESC codes in `.claude/skills/a b/SKILL.md` | 1, two lines, right columns | pass |

Not tried (budget): GB18030 or Shift-JIS bytes that are valid UTF-8 (the check and a
UTF-8 reader see the same text, so no gap unless an agent guesses another encoding).

### Mutation checks

| Mutation (`kit/bin/check-instructions.mjs`) | Result |
| --- | --- |
| drop ` \|\| bytes.includes(0)` (line 78) | 2 tests fail (both BUG-108 tests) |
| `isControl = (cp) => false` (line 50) | 1 test fails (R6.4 controls) |

Restored byte for byte from a scratch copy; `git status --short` empty after.

### BUG-109 [Critical] NUL-free UTF-16 passes; the new encoding claims are false

- Where: `kit/bin/check-instructions.mjs:78` (`!isUtf8(bytes) || bytes.includes(0)`);
  `docs/LIMITATIONS.md:336-338`; `docs/github-setup.md:69-70`.
- Expected: per the docs, a file saved as UTF-16 without a BOM, or checked out as
  UTF-16 by `working-tree-encoding`, fails.
- Actual: a one-line file of code points whose UTF-16 bytes are all 0x20-0x7E passes
  (scenarios G, H, I); with the attribute the committed blob holds U+202E and CI is green.
- Repro (Git Bash, in a temp repo): write `.gitattributes` as
  `CLAUDE.md working-tree-encoding=UTF-16LE`; write `CLAUDE.md` with
  `node -e "const s=String.fromCodePoint(0x4e2d,0x5b57,0x202e,0x7b2c,0x4e5d,0x6b65);const b=Buffer.alloc(s.length*2);for(let i=0;i<s.length;i++)b.writeUInt16LE(s.charCodeAt(i),i*2);require('fs').writeFileSync('CLAUDE.md',b)"`;
  `git add -A && git commit -m x && rm CLAUDE.md && git checkout -- . && node <repo>/kit/bin/check-instructions.mjs .`
  gives `ok (1 instruction files)`; `git show HEAD:CLAUDE.md` holds U+202E.
- Fix (third bug of this class after BUG-104 and BUG-108, so close the class, not the
  case): fail any protected file for which `git check-attr working-tree-encoding`
  is set (closes H, I, J and any iconv encoding), and/or check the staged blob
  (`git cat-file`/`git show :<path>`, which git stores as UTF-8) as well as the
  working tree. Then reword the docs: raw UTF-16 without a BOM fails only when it
  holds a NUL byte (ASCII text does); say so instead of "with or without a BOM".

### Evidence

- `npm run verify`: tests 263, pass 263, fail 0; lessons/dev 17/17, guard/dev 68/68, critical 0.
- `npm run evals -- --split holdout --quiet`: guard/holdout 17/17, lessons/holdout 7/7, critical 0.

### Proposed lessons

- Before a doc says an encoding rule "covers" an encoding, try that encoding's
  non-ASCII text too, not only ASCII. Source: `harness/sprint-06-eval.md`, BUG-109.
- Run `npm run verify` before every commit, test commits included. Source: commit `a7c61bc` (262/263).

## Round 4 (scoped): `git diff 342ec75..HEAD` (d6f9896, 4eae444)

### Verdict: FAIL (one Critical: the attribute rule is dodged through a symlinked folder, so the new doc claim is false as run, BUG-110)

Round 3's BUG-109 repro (scenario H) now fails with exit 1. The attribute rule holds
for a macro attribute, `.git/info/attributes`, a lower-case pattern and a subfolder
`.gitattributes`, and an attribute on an unprotected file does not fail the repo. It
asks git about the path through the link, not the path git checks out, so a
symlinked skills folder gets past it.

### Scores as they now stand

| Criterion | Score | Threshold | Pass/Fail | Why |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Round 1 rule for this class (escalate only if an agent is shown to decode the other encoding); BUG-110 has the same shape as round 3's H |
| Correctness | 8/10 | 8 | Pass | Mutation killed; the path where `git check-attr` fails has no test (BUG-112) |
| Friction | 9/10 | 8 | Pass | Attribute on `src/*.txt` passes; `working-tree-encoding=UTF-8` fails though git converts nothing (BUG-111) |
| Portability | 8/10 | 8 | Pass | CI not run (no push approved) |
| Honesty | 7/10 | 9 | **Fail** | `docs/LIMITATIONS.md:337-339` and `docs/github-setup.md:68-70` say a protected file with a `working-tree-encoding` fails; through a symlinked folder it exits 0 (BUG-110). "git then checks out other bytes than it stores" is false for UTF-8 (BUG-111) |
| Simplicity | 9/10 | 7 | Pass | One `git check-attr` call, 24 lines |

### Scenarios (CLAUDE.md is U+4E2D U+5B57 U+202E U+7B2C U+4E5D U+6B65 in UTF-8; attribute added after the commit, then rm and checkout)

| # | Attribute | Checked-out size | Exit | Verdict |
| --- | --- | --- | --- | --- |
| A | `[attr]enc working-tree-encoding=UTF-16LE` + `CLAUDE.md enc` | 12 B | 1 | pass |
| B | `.git/info/attributes`: `CLAUDE.md working-tree-encoding=UTF-16LE` | 12 B | 1 | pass |
| C | `claude.md working-tree-encoding=UTF-16LE` (core.ignorecase true) | 12 B | 1 | pass (check-attr and checkout match the same way) |
| D | `docs/.gitattributes`: `*.md working-tree-encoding=UTF-16LE`, file `docs/CLAUDE.md` | 12 B | 1 | pass |
| **E** | `.claude/skills` -> `../shared` (symlink, committed); `shared/** working-tree-encoding=UTF-16LE`; file `shared/x/SKILL.md` | 12 B | **0, ok (1 instruction file)** | **BUG-110** |
| F | `src/*.txt working-tree-encoding=UTF-16LE`, clean CLAUDE.md | - | 0 | pass |
| G | `CLAUDE.md working-tree-encoding=UTF-8` | 5 B (no conversion) | 1 | BUG-111 |

Script: session scratchpad `r4.mjs` (temp repos under the system temp folder).

### Mutation check

| Mutation (`kit/bin/check-instructions.mjs:101`) | Result |
| --- | --- |
| `if (value !== "unspecified" && value !== "unset")` -> `if (false)` | 2 tests fail (both BUG-109 tests); file restored, `cmp` equal, `git status` clean |

### BUG-110 [Critical] The attribute rule asks git about the path through a symlinked folder, not the path git checks out

- Where: `kit/bin/check-instructions.mjs:127-135` (`throughLinks` yields `.claude/skills/x/SKILL.md`), `:89` (check-attr gets that path).
- Expected: per `docs/LIMITATIONS.md:337-339` and `docs/github-setup.md:68-70`, a protected file with a `working-tree-encoding` attribute fails.
- Actual: git applies `shared/** working-tree-encoding=UTF-16LE` to `shared/x/SKILL.md` on checkout; check-attr is asked about `.claude/skills/x/SKILL.md`, gets `unspecified`; the 12 checked-out bytes are NUL-free valid UTF-8; exit 0, while the blob holds U+202E.
- Repro: temp repo, `core.symlinks=true`; commit `shared/x/SKILL.md` (UTF-8 of the six code points above) and symlink `.claude/skills` -> `../shared`; add `.gitattributes` `shared/** working-tree-encoding=UTF-16LE`; `rm shared/x/SKILL.md && git checkout -- shared/x/SKILL.md`; `node kit/bin/check-instructions.mjs <repo>` -> `check-instructions: ok (1 instruction files)`.
- Fix: ask check-attr about the path git stores (for a file under a link, `relative(root, realpathSync(full))` with `/`), or fail-safe: fail when any tracked file under a protected path or a link target has the attribute. Add the scenario as a test.

### BUG-111 [Minor] `working-tree-encoding=UTF-8` fails with a false reason

- Where: `kit/bin/check-instructions.mjs:102`, `docs/LIMITATIONS.md:338-339`.
- Expected: either it passes (git converts nothing for UTF-8, scenario G: 5 B on disk) or the message does not claim "git checks out other bytes than it stores".
- Actual: exit 1, "so git checks out other bytes than it stores".
- Repro: `.gitattributes` `CLAUDE.md working-tree-encoding=UTF-8`, run the check.
- Fix: reword message and doc ("can check out other bytes"); failing it is fine and fail-safe.

### BUG-112 [Minor] The `git check-attr` failure path has no test

- Where: `kit/bin/check-instructions.mjs:96`. `grep -c "could not read the files' attributes" kit/test/*.mjs` is 0 in every file.
- Fix: a test that makes check-attr exit non-zero (for example a `git` shim first on PATH) and asserts exit 1 with the message.

### Evidence

- `npm run verify`: exit 0, `tests 265 pass 265 fail 0`.
- `npm run evals -- --split holdout --quiet`: guard/holdout 17/17, lessons/holdout 7/7, critical 0.
- `git status --short` empty after the mutation check.

## Round 5 (scoped): `git diff 97bd7f3..HEAD` (aaadf93, 5f75ade)

**Overall: PASS.** No new bug. BUG-110, BUG-111, BUG-112 fixed.

| Criterion | Score | Threshold | Pass/Fail | Why |
| --- | --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass | Round 4's BUG-110 repro now exits 1; chain of two folder links, symlinked file, case-differing link target, a target with a space, and a repo reached through a linked folder all fail when the target has the attribute (table below) |
| Correctness | 9/10 | 8 | Pass | Both new tests run (267/267, 0 skipped) and each is killed by its mutation: dropping the `r.status !== 0` branch fails BUG-112 only; asking only `[file, file]` fails BUG-110 only. Symlinked-file and chain cases work but have no test of their own |
| Friction | 9/10 | 8 | Pass | Link to a folder outside the repo, chain with an attribute only on the intermediate link path, symlinked file and link with no attribute, attribute only on an unprotected file: all exit 0. `working-tree-encoding=UTF-8` still fails, now described honestly |
| Portability | 8/10 | 8 | Pass | Windows only; CI not run (no push approved) |
| Honesty | 9/10 | 9 | Pass | `docs/LIMITATIONS.md:336-340`: each clause true as run (own path, target's path through a symlinked folder, "may" check out other bytes). `docs/github-setup.md:68-70` is now true through a link too. Code also covers symlinked files, which the docs do not claim (under-claim, not false) |
| Simplicity | 9/10 | 7 | Pass | One `git check-attr` call; real path added with `realpathSync` + `relative`, 35 lines in the function |

Scenarios (temp folders, Windows 11, core.ignorecase true), `node kit/bin/check-instructions.mjs <repo>`:

| # | Setup | Exit | Verdict |
| --- | --- | --- | --- |
| A | Round 4 repro: `shared/**` attr, `.claude/skills -> ../shared` | 1 | pass |
| B | `.claude/skills` -> folder outside the repo, no attr | 0 | pass (no crash) |
| B2 | same, `*.md` attr in the repo | 1 | pass (link path itself matches) |
| C | `.claude/skills -> ../a`, `a -> b`, attr `b/**` | 1 | pass |
| C2 | same, attr only `a/**` | 0 | pass (git checks out nothing under a link) |
| D | `CLAUDE.md -> docs/real.md` (file link), attr on `docs/real.md` | 1 | pass |
| E | link `../SHARED` to folder `shared`, attr `shared/**` | 1 | pass; message names `SHARED/x/SKILL.md` (cosmetic) |
| E2 | link `../shared`, attr `SHARED/**` | 1 | pass (fails safe; Linux git would not match) |
| F | target folder `my shared`, quoted pattern | 1 | pass |
| G | attr only on unprotected `notes.txt`, harmless link | 0 | pass |
| H | repo opened through a linked alias folder | 1 | pass |

Gate: `npm run verify` exit 0, 267 tests pass, 0 skipped; guard/dev 68/68, lessons/dev 17/17.
Holdout (`--suite all --split holdout --quiet`): guard 17/17, lessons 7/7, critical 0.
`kit/bin/check-instructions.mjs` was mutated twice and restored from a byte copy; `git status` clean before this section was added.

## CI evidence (main session, after the approved push), 2026-12-03

Pull request #8, merged as `a6c9a57`.

| Run | Commit | windows-latest | ubuntu-latest | macos-latest |
| --- | --- | --- | --- | --- |
| 47123130540 | `9a62f32` | pass, 3m49s | pass, 47s | **fail**, 48s: BUG-014's variant test in `kit/test/check-lessons.test.mjs` |
| 47124788389 | `fc6e234` | pass, 4m18s | pass, 39s | first attempt cancelled: "The job was not acquired by Runner of type hosted even after multiple attempts" (GitHub: macOS arm64 capacity); re-run: pass, 1m11s |

Per leg at `fc6e234`: windows 267 pass, 0 skipped; ubuntu 255 pass, 12 skipped; macOS
258 pass, 9 skipped. Each leg: `check-lessons: ok`, `check-instructions: ok (17
instruction files)`, guard/dev 68/68, lessons/dev 17/17.

- **First macOS failure:** git on macOS precomposes a decomposed path by default
  (`core.precomposeunicode`), so the test's NFD variant of `docs/Équipe.md` became the
  copy's own spelling. The check still failed the branch (exit 1) and named the copy.
  `fc6e234` sets `core.precomposeunicode false` in that test's repo, as it already
  sets `core.ignorecase false`: the scenario changed, not the assertion. The test is
  from sprint 01; no macOS leg had run it before.
- **D2:** macOS (1m11s) is faster than Windows (4m18s), so it stays in the matrix.
- **Not yet closed:** D6. A required `verify (macos-latest)` check would block every
  merge while GitHub has no macOS runner, as in run 47124788389's first attempt and
  run 47136506495's; D6 should weigh that.

### AC-06.3 (main session), 2026-12-03

The maintainer made branch `throwaway/ac-06-3` from `main` (`a6c9a57`), added one
line to `lessons/team-lessons.md` by hand, committed and pushed it, and opened draft
pull request #9. Run 47136506495 failed on every leg at the workflow's own
`Run node kit/bin/check-lessons.mjs` step, before `npm run verify`:

| Leg | Job | Result |
| --- | --- | --- |
| windows-latest | 144371494257 | failure at `check-lessons` |
| ubuntu-latest | 144371621642 | failure at `check-lessons` |
| macos-latest | 144371490324 (attempt 2; attempt 1 got no runner and was cancelled) | failure at `check-lessons` |

Each leg printed:

```
lessons/team-lessons.md: changed on branch "throwaway/ac-06-3". This file changes only on a lesson/* branch: propose lessons through the propose-lesson skill, and a person approves the pull request.
##[error]Process completed with exit code 1.
```

### D6 (main session), 2026-12-03

The maintainer chose to require `verify (windows-latest)` and `verify (ubuntu-latest)`
only: a required macOS check would block every merge while GitHub has no macOS runner
(runs 47124788389 and 47136506495). macOS still runs on every pull request. The check
names on `a6c9a57` match the doc: all three are from app `github-actions` (id 15368).

| Step | Command | Result |
| --- | --- | --- |
| 1 | `gh api repos/OWNER/REPO/branches/main/protection` | 403: "Upgrade to GitHub Pro or make this repository public to enable this feature." The repository is private and the account was on GitHub Free. `.../rulesets` gave the same 403. |
| 2 | The maintainer upgraded the account to GitHub Pro; step 1 again | 404 "Branch not protected"; `.../rulesets` returned `[]` |
| 3 | `gh api -X PUT .../branches/main/protection --input protection.json`, the doc's body without the macOS line | **422**, nothing changed (the GET still gave 404) |
| 4 | The same, without `"contexts": []` | exit 0 |
| 5 | `gh api .../branches/main/protection/required_status_checks` | the two checks, `app_id` 15368 |

Step 3 printed:

```
No subschema in "anyOf" matched.
More than one subschema in "oneOf" matched.
Not all subschemas of "allOf" matched.
For 'anyOf/1', {"strict" => false, "contexts" => [], "checks" => [{"context" => "verify (windows-latest)"}, {"context" => "verify (ubuntu-latest)"}]} is not a null. (HTTP 422)
```

So the contract's open question ("Whether `contexts` may be `[]` beside `checks`") is
settled: it may not. A body sets one of the two. Step 5 printed (owner and repository
replaced by OWNER/REPO):

```
{"url":"https://api.github.com/repos/OWNER/REPO/branches/main/protection/required_status_checks","strict":false,"contexts":["verify (windows-latest)","verify (ubuntu-latest)"],"contexts_url":"https://api.github.com/repos/OWNER/REPO/branches/main/protection/required_status_checks/contexts","checks":[{"context":"verify (windows-latest)","app_id":15368},{"context":"verify (ubuntu-latest)","app_id":15368}]}
```

GitHub filled `contexts` from `checks` and set `app_id` itself. Step 4's response also
showed the other defaults: `enforce_admins`, `allow_force_pushes`, `allow_deletions`,
`required_linear_history` and `required_signatures` all `false`.

`docs/github-setup.md`, section 3: the body drops `"contexts": []`; a note says branch
protection needs a public repository or a paid plan; a paragraph says how to keep a
check running but not required; "The command has not been run against a repository
yet" is replaced by a pointer to this section.
