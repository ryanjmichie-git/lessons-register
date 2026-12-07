# Sprint 07 evaluation — Docs and release

Contract: `harness/sprint-07-contract.md`. Branch: `feature/07-docs`.

## docs-reviewer, round 1 (fresh context), at `e8c84b3`

Run by the main session on 2026-12-03; 74.5k tokens (harness count) against a 40k
budget. The report below is the subagent's final message, verbatim.

---

## docs-reviewer: sprint 07

**AC-07.1: FAIL.** I found three false claims (Critical) and one setup step that fails as written (Major). Each fix is one clause or one sentence. Everything else holds up:
- Both setup paths work as written from Git Bash. `npm run verify` and the installer dry run also work from PowerShell and cmd.
- Every number in the Evidence section matches `evals/README.md`, `docs/hillclimb-log.md` and `harness/sprint-06-eval.md`.
- R7.2, R7.3 and R7.4 are met.
- The guide is 567 words.
- No private person or company is named in prose.

### Findings (most serious first)

1. **docs/GUARDING-INSTRUCTION-FILES.md:43 — Critical — False claim about a tool.**
   - The guide says "An explicit `ask` rule prompts in every mode, bypassPermissions included."
   - The note it cites says otherwise. `docs/research/claude-code-precedence.md` §5 says: "dontAsk: ask rules are denied, not prompted." `docs/LIMITATIONS.md:383` also says "Denied."
   - Fix: "No mode approves an explicit `ask` rule on its own: it prompts in every mode, bypassPermissions included, and dontAsk denies it."

2. **README.md:20 — Critical — False claim about the kit.**
   - The Stop gate row says "While it fails, Claude keeps working."
   - `kit/bin/stop-verify.mjs:27,263` let the turn end after 3 identical failures or 8 blocks in a turn. `docs/LIMITATIONS.md:103` and `docs/stop-gate.md:35` say so too. The README's five limits do not mention it.
   - Fix: "While it fails, Claude keeps working, up to 3 identical failures or 8 tries in one turn ([docs/stop-gate.md](docs/stop-gate.md))."

3. **docs/GUARDING-INSTRUCTION-FILES.md:18 and README.md:21 — Critical — Overstated claim.**
   - The guide says "CI and CODEOWNERS see every pull request, whichever agent made it." README row 3 says "On each pull request."
   - `docs/research/cloud-agents.md` §1b says a push with the default `GITHUB_TOKEN` starts no workflow. Copilot's workflows wait for a person's approval (§4). The guide's own table (line 32) states the exception, so this is the mildest of the three.
   - Fix: change "every pull request, whichever agent made it" to "every pull request that starts a workflow (one exception: see the table)."

4. **README.md:75-77 and 88-92 — Major — Step 5 fails on the no-package.json path.**
   - Step 3 offers `.lessons-register.json` as the place for `verify` when there is no `package.json`. Step 5 then runs `npm run verify`.
   - I ran this. It fails with `npm error code ENOENT ... package.json` (exit 127). The README does not tell that reader what to run instead.
   - Fix: add to step 5: "With no package.json, run the two `node` commands from step 3."

5. **README.md:55-59 — Minor — The copy step gives no Windows command.** R7.1 asks for Windows commands first. Step 2 is a table only. A reader can copy the files in Explorer, so this does not block anyone. Fix: none needed, or one line of PowerShell `Copy-Item -Recurse`.

6. **docs/GUARDING-INSTRUCTION-FILES.md:16 — Minor — "in any folder" is true only for the user-profile install.** The repository setup guards sessions in that one repository. Fix: "in any folder, with the user-profile install."

7. **README.md:163, 197 — Minor — Undefined terms.** An outsider does not know "dev cases" or "sealed holdout." Fix: "the dev cases (used while building) and the sealed holdout (cases kept hidden from the builder)."

8. **docs/LIMITATIONS.md:390, 400 — Minor — Undefined terms.** "Grok bake-offs" and "seed lessons" are not explained in LIMITATIONS or the README. Fix: one clause, e.g. "the Grok bake-offs (the agent runs that produced the seed lessons in `evals/lessons/seed.md`)."

9. **Plain language — Minor — Sentences over 25 words.** The ste-explain skill was not checked, because `~/.claude` is read-only for this repo. I counted by script instead, excluding code and the bold lead-ins.
   - README: 3, 133, 182 (twice, 31 and 37 words).
   - The guide: 9 (27 words).
   - LIMITATIONS: 71 in total. Two are in the part this sprint touched: 390 and 399.
   - `docs/github-setup.md`: 7. `docs/stop-gate.md`: 7.
   - The contract allows these: fix them in the sections this sprint touched and list the rest.

10. **Commit history — Nit, no action needed.**
    - 8 merge-commit subjects ("Merge pull request #N from <handle>/feature/...") carry the account handle. GitHub generated them. This is the same reading as D7's URLs. Suggest D7 mention it.
    - One commit's author field carries the maintainer's full name (a GitHub web merge). The brief accepts author fields.
    - The tree contains no other personal name, email or handle. `git grep` found only `t@t.invalid` test emails. Two public-author source links in `docs/BEST-PRACTICES.md:19,32` are public sources, not private people.

R7.3 coverage is complete:
- ran once: :390
- no run data: :397
- paired replay, about 90 runs and $290: :399
- shell-write gap: :43
- "ask" per mode: :370
- cloud agents: :236, :297, :332

R7.4 is met (README:23, guide:20). For R7.5, see item 10.

### Setup walk-through

**Where:** a temp folder, `C:\Users\User\AppData\Local\Temp\drv07.CAuU`.

**Clone:** the GitHub URL is private, so I cloned this local checkout in its place: `git clone c:/Users/User/Desktop/lessons-register lessons-register`. That worked, at HEAD `e8c84b3`. Node v24.14.1; Claude Code 2.1.334.

**Repository setup.** Target: a fresh git repo containing `package.json`, `CLAUDE.md` and `AGENTS.md`, with one commit on `main`. Shell: Git Bash.

| Step | Command | Result |
| --- | --- | --- |
| 1 | `git switch -c lesson/setup` | exit 0 |
| 2 | copy-table rows, done with `cp` | done |
| 3 | `verify` script added | done |
| 4 | `node .claude/hooks/sync-lessons.mjs` | "sync-lessons: wrote AGENTS.md", exit 0 |
| 5 | `npm run verify` | "check-lessons: ok (… 0 lessons)", "check-instructions: ok (10 instruction files)", exit 0 |
| check | PreToolUse `Edit` of `CLAUDE.md` piped to the copied guard | `"permissionDecision":"ask"` |
| check | PreToolUse `Edit` of the register on `lesson/setup` | no output, exit 0 (allowed) |
| 6 | commit, switch to `main`, `merge --no-ff`, `npm run verify` | exit 0 |
| 5 | `npm run verify` from PowerShell | ok, exit 0 |
| step-3 alternative | `.lessons-register.json` with no `package.json`, then `npm run verify` | **ENOENT, exit 127** (finding 4) |

**User-profile setup.** `HOME` and `USERPROFILE` pointed at a temp `home`; `CLAUDE_CONFIG_DIR` at a temp `cfg`. I put a `settings.json` in `cfg` first, to test the backup.

| Command | Result |
| --- | --- |
| `node lessons-register/kit/bin/install-guard.mjs` | "Dry run: nothing is written", "Config folder: …\cfg (from CLAUDE_CONFIG_DIR)", exit 0 |
| same dry run, from PowerShell | same output, exit 0 |
| same dry run, from cmd | same output |
| `… --apply` | "Installed the guard"; the guard copied to `cfg\hooks\lessons-register\`; timestamped backup made; entry added with `onFailure: block`; exit 0 |
| `… --apply` again | "Already installed; nothing changed." |
| `… --remove` | "Removed the guard"; the copy and the entry are gone; both backups kept; exit 0 |

Nothing was written to the temp `home`, and the real profile was never touched.

**Other checks:**
- `node --test scripts/dev/readme.test.mjs`: 4 tests, 4 pass (AC-07.2 ×2, AC-07.3, AC-07.4).
- The repository's `git status` is clean afterwards. I changed no file in the repo.
- No holdout file was opened.

**Cleanup:** the permission system denied `rm -rf` on the temp folder, and I did not work around it. Please delete `C:\Users\User\AppData\Local\Temp\drv07.CAuU` yourself. My sentence-length script is at `C:\Users\User\AppData\Local\Temp\claude\s\307281389279\scratchpad\long.mjs`.

---

### Main session check of round 1

Each Critical and Major repro was run or read before any fix:

| # | Repro | Result |
| --- | --- | --- |
| 1 | `docs/research/claude-code-precedence.md:73` | "dontAsk: ask rules are denied, not prompted." Confirmed |
| 2 | `kit/bin/stop-verify.mjs:26-27`, `docs/stop-gate.md:35-36` | `MAX_IDENTICAL = 3`, `MAX_BLOCKS_PER_TURN = 8`. Confirmed |
| 3 | `docs/research/cloud-agents.md` §1b, line 63 | No workflow on a default-`GITHUB_TOKEN` push; Copilot's workflows wait for approval. Confirmed |
| 4 | `npm run verify` needs a `package.json` | Confirmed by the reviewer's run (exit 127) |

### Round 1 fixes (main session)

| Finding | Fix |
| --- | --- |
| 1 Critical | Guide: "No mode approves an explicit `ask` rule on its own: it prompts even in bypassPermissions, and dontAsk denies it." |
| 2 Critical | README layer table: "up to 3 identical failures or 8 tries in one turn", linking `docs/stop-gate.md`. |
| 3 Critical | Guide layer 3: "each pull request that starts a workflow ... The table shows the exceptions." README row 3: "On each pull request that starts a workflow". |
| 4 Major | README step 5: "With no `package.json`, run the two `node` commands from step 3 instead." |
| 5 Minor | Step 2 says "in File Explorer or any shell". No PowerShell copy command: the test could not run it through cmd. |
| 6 Minor | Guide layer 1: "in one repository, or in every folder with the user-profile install". |
| 7 Minor | README: the dev cases are "used while building"; the holdout cases are ones "the builder never reads". |
| 8 Minor | LIMITATIONS: the Grok bake-offs "gave one task to several agent setups, side by side"; the seed lessons in `evals/lessons/seed.md` cite the sweep. |
| 9 Minor | Long sentences split where this sprint wrote or rewrote text: README 3, 132, 182; guide 5; `docs/github-setup.md` 79 (D6's line); LIMITATIONS 390, 399, 406. Not changed (contract: listed only): the other long sentences in LIMITATIONS, `docs/github-setup.md` and `docs/stop-gate.md`. The script counts a bold lead-in with its sentence, so README 150 and 182 (AC-04.3) remain on its list, each under 25 words without the lead-in. |
| 10 Nit | Not changed. For the maintainer before the repository goes public: GitHub's merge-commit subjects carry the account handle, and one web-merge commit's author field carries the maintainer's full name. |

After the fixes: `npm run verify` exit 0, 271/271 tests, guard/dev 68/68, lessons/dev
17/17; the guide is 593 words.

## docs-reviewer, round 2 (scoped, fresh context), at `f650967`

Run by the main session on 2026-12-03; 69.2k tokens (harness count) against a 30k
budget. The report below is the subagent's final message, verbatim.

---

## docs-reviewer, round 2 (scoped), at `f650967`

**AC-07.1: PASS.** The diff fixes all four round 1 Critical and Major findings, and the code and the cited notes back each fix. I found no new Critical or Major. The findings below are Minor, plus one Nit.

**Round 1 fixes, checked against the sources:**
- **Critical 1** (guide:45-47). Backed by `docs/research/claude-code-precedence.md:66-68` ("no mode auto-approves"), :73-74 (dontAsk denies) and :75 (bypassPermissions still prompts).
- **Critical 2** (README:20). Matches `kit/bin/stop-verify.mjs:26-27,263`. But see finding 2.
- **Critical 3** (guide:19-20, README:21). Matches `docs/research/cloud-agents.md:33,72`. But see finding 4.
- **Major 4** (README:94). I ran the no-`package.json` path in Git Bash in `C:\Users\User\AppData\Local\Temp\drv07r2.qTSx`. Both checks printed `ok` and exited 0. But see finding 1.

**Other checks:**
- `node --test scripts/dev/readme.test.mjs`: 4/4 pass.
- The guide is 593 words.
- The diff and the commit message add no names.
- The repo is unchanged (`git status` clean). I opened no holdout file.
- The temp folder above is still there. Please delete it.

### Findings (most serious first)

1. **README.md:94 — Minor — "run the two `node` commands from step 3" can fail on Windows.** Step 3 shows the two commands only as one string joined by `&&`. Windows PowerShell 5.1 is the Windows 11 default. I pasted the string there and got: "The token '&&' is not a valid statement separator in this version." **Fix:** show the two commands in a code block, one per line.

2. **README.md:20 — Minor — "up to 3 identical failures or 8 tries in one turn" reads as if both limits reset each turn.** Only the 8 resets. The identical count carries over to the next turn (`stop-verify.mjs:261`; `kit/test/stop-verify.test.mjs:293`, "the count carries over to the next turn"). So a later turn that ends on the same failure is let go with no block. `docs/LIMITATIONS.md:103-106` does not say this either. Also, the README says "tries" where the linked `docs/stop-gate.md:36` says "blocks". **Fix:** write "up to 3 identical failures in a row, or 8 blocks in one turn". Add to LIMITATIONS:105: "If a later turn ends on the same failure, the gate lets it end without a block."

3. **README.md:4-5 — Minor — The new opening overstates the guard.** "has a person approve each edit to those files" has no exceptions. But shell writes skip the guard (README:143). On a `lesson/*` branch, an edit to the register goes through with no prompt (`guard-instructions.mjs:122`); there the pull request is the approval. The Limits section on the same page qualifies this, and round 1 passed the older sentence that said the same. So this is not Critical. **Fix:** "This kit asks a person before Claude Code's edit tools change those files".

4. **docs/GUARDING-INSTRUCTION-FILES.md:19-20, README.md:21 — Minor — CODEOWNERS is tied to the wrong condition.** CODEOWNERS applies to any pull request (`cloud-agents.md:77`), not only to those that start a workflow. Also, once the sentence covers only pull requests that start a workflow, it has no exceptions, so "The table shows the exceptions" points at nothing. **Fix:** "CI sees each pull request that starts a workflow; the table shows which agents' pull requests may not. CODEOWNERS sees every pull request."

5. **README.md:169 — Minor — "which the builder never reads" claims more than anything enforces.** No check blocks reading the holdout. Only a rule says not to (CLAUDE.md hard rules; `evals/README.md:45-46`). Only edits are denied (`.claude/settings.json:62`, `scripts/dev/protect-harness.mjs:33`). **Fix:** "which the builder is not allowed to read".

6. **docs/LIMITATIONS.md:390-392, 400 — Minor — The new pointer makes "seed lessons" mean a two-lesson file.** `evals/lessons/seed.md` holds 2 lessons, and both cite the sweep. Two problems follow:
   - Nothing ties the arena sentence to those lessons.
   - "rebuilds about 10 tasks from the seed lessons" now reads as 10 tasks from 2 lessons.

   The five original lessons, which cite both bake-offs, are in `kit/test/fixtures/seed-lessons-original.md`. **Fix:** add "the original five, in `kit/test/fixtures/seed-lessons-original.md`, cite both."

7. **docs/GUARDING-INSTRUCTION-FILES.md:50-52 — Nit — "documented only for auto mode" is slightly too strong.** `claude-code-hooks.md` §5 also quotes a general line with no mode: `"ask"` "prompts the user to confirm." **Fix:** "is documented mode by mode only for auto mode".

---

### Round 2 fixes (main session)

Repros read first: `kit/bin/stop-verify.mjs:261` (`state.identical + 1`) and the test at
`kit/test/stop-verify.test.mjs:293` confirm finding 2. For finding 6, the five original
lessons cite "the Grok sweep" and "the pilot"; nothing in this repository says the pilot
is grok-bakeoff-arena, so the text says "a pilot run", not "both".

| Finding | Fix |
| --- | --- |
| 1 | Step 5: the two checks in their own code block, one per line (the README test now runs them too). |
| 2 | README: "up to 3 identical failures in a row or 8 blocks in one turn". LIMITATIONS, "It lets a red turn end": the count carries over, and a later turn that ends on the same failure is let go without a block. |
| 3 | README opening: "asks a person before Claude Code's edit tools change those files". |
| 4 | Guide layer 3: "CODEOWNERS sees every pull request. CI sees each one that starts a workflow; the table shows which agents' pull requests may not." README row 3: "On each pull request (CI: when it starts a workflow)". The guide's closing "CI checks each pull request" had the same overclaim; it now says "that starts a workflow". |
| 5 | README: "which the builder is not allowed to read", in both places. |
| 6 | LIMITATIONS: "The five seed lessons (`kit/test/fixtures/seed-lessons-original.md`) cite the sweep and a pilot run." |
| 7 | Guide: "documented mode by mode only for auto mode". |

## Evaluator (fresh context), at `e32d005`

Run by the main session on 2026-12-03; 56.7k tokens (harness count) against a 40k cap
the maintainer chose. The report below is the subagent's final message, verbatim.

---

## Sprint 07 evaluation (evaluator, fresh context)

Date: 2026-12-03. Contract: `harness/sprint-07-contract.md`. Commit evaluated: `e32d005`. Repository unchanged (`git status` clean). One temp clone was left at `/tmp/tmp.whN8XH3G8t/lr`: a permission rule denied the `rm -rf`, so a person should delete it.

### Commands run

```
npm run verify
ℹ tests 271  ℹ pass 271  ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
guard/dev: 68/68 pass | critical 0 | soft 0 | friction 0 | errors 0

npm run evals
guard/dev: 68/68 pass | critical 0 ...   lessons/dev: 17/17 pass | critical 0 ...

npm run evals -- --split holdout --quiet
guard/holdout: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
lessons/holdout: 7/7 pass | critical 0 | soft 0 | friction 0 | errors 0

(temp clone) node --test scripts/dev/readme.test.mjs   -> 4/4 pass
(temp clone) node <scratchpad>/mut.mjs <clone>          -> 20 mutations, table below
```

### Scores

| Criterion | Score | Threshold | Pass/Fail |
| --- | --- | --- | --- |
| Protection | 10/10 | 10 | Pass (no kit change; holdout green) |
| Correctness | 8/10 | 8 | Pass (the test is weaker than D3 says, BUG-113) |
| Friction | n/a | 8 | not touched |
| Portability | 9/10 | 8 | Pass (temp paths contain spaces; cmd on Windows, sh elsewhere; PowerShell not run, as the contract states) |
| Honesty | 9/10 | 9 | Pass (claims sampled below hold; BUG-115) |
| Simplicity | 8/10 | 7 | Pass (181 lines with a small markdown parser. Each part earns its place.) |

### Overall: PASS

No Critical bugs. Must-pass items are green. AC-07.2 is met as the spec words it: every command is run or listed in Manual checks.

### Mutation check of readme.test.mjs (README.md / guide mutated in the clone)

| Mutation | Result |
| --- | --- |
| drop hooks row / settings row / register row | killed |
| drop `git switch -c lesson/setup`; branch `setup` instead | killed |
| drop sync-lessons step; hooks to `.claude/hook/` | killed |
| add `rm -rf .claude`, a `powershell` block or a `sh` block | killed |
| `--apply` typo; add `--remove` after `--apply` | killed |
| break a link (`docs/stop-gat.md`, `docs/LIMITS.md`) | killed |
| guide to 651 words | killed |
| **drop the skill row** | **survived** |
| **drop the CLAUDE.md import row** | **survived** |
| **verify = `node -e 0` (and fallback block too)** | **survived** |
| `rm -rf .claude` also pasted as text under Manual checks | survived (substring match, by design) |
| a command in a `~~~` fence | survived (the parser sees only backtick fences) |

Home-folder safety: the user-profile test sets HOME, USERPROFILE and CLAUDE_CONFIG_DIR to temp folders. It also checks that the dry run names the temp config folder before `--apply` runs. That holds. Gap in BUG-114.

### Bugs

#### BUG-113: Minor. Two copy-table rows and the verify line are not checked by the test
**Where:** `scripts/dev/readme.test.mjs:112-130`. Contract Verification: "drop a copy-table row → the guard-asks assertion fails".
**Expected:** D3 says the test proves the setup works. Dropping any row, or emptying verify, should make it fail.
**Actual:** The test passes when the README drops the `claude-md-import.md` row (Claude Code would never load the register), drops the propose-lesson skill row, or sets `verify` to `node -e 0`. README step 5 says "Each kit check prints `ok`", and no assertion checks that. So the contract's mutation claim is false for 2 of 5 rows. Do not report it as done.
**Repro:** in a clone, delete README.md line 59 (or line 57), then run `node --test scripts/dev/readme.test.mjs`. It still shows 4 pass.
**Fix:** after the steps, check three things:
- `CLAUDE.md` includes `@lessons/team-lessons.md`;
- `.claude/skills/propose-lesson/SKILL.md` exists;
- the `npm run verify` output includes `ok` twice.

#### BUG-114: Minor. The repository test runs README commands with the real HOME
**Where:** `scripts/dev/readme.test.mjs:72,82,109`
**Expected:** No README command reaches the real machine, whatever the README says.
**Actual:** `runnable` accepts any command starting with `git`, `node` or `npm`. The repository test runs it with `env()`, which keeps the real HOME and USERPROFILE. A README line such as `npm install -g x` or `git config --global ...` in "Set up a repository" would run against the real profile. The installer itself is safe here: the temp repo holds no `kit/`.
**Repro:** read lines 72 and 109. HOME and USERPROFILE are not overridden in the first test.
**Fix:** build one temp-home env for both tests, the same one the user-profile test uses.

#### BUG-115: Minor. R7.6 deferral not yet recorded where the contract says
**Where:** contract table, "R7.6 | Deferred (D8) | recorded in HANDOFF.md". `HANDOFF.md:100` and `NEXT_SESSION.md:8` still say "ask the maintainer about … R7.6 first".
**Expected:** HANDOFF.md records that R7.6 is deferred until the repo is public.
**Actual:** Only contract D8 says so. This is due at `/repo-handoff` (order of work, step 7), so it is open, not false.
**Repro:** `grep -n "R7.6" HANDOFF.md NEXT_SESSION.md`
**Fix:** write the deferral and its reason into HANDOFF.md at handoff.

### Requirements

| ID | Verdict | Evidence |
| --- | --- | --- |
| R7.1 / AC-07.2 | met (BUG-113 gap) | D1 order holds (README headings 11-199); test runs both setups |
| R7.2 / AC-07.3 | met | coverage table has all six D4 rows; word-count mutation killed |
| R7.3 | met | `docs/LIMITATIONS.md:11,189,372,388`: three `##` parts, "ask" `###` under Real constraints, three new Not-yet-verified items |
| R7.4 | met | guide "git, or a local file-history tool"; no tool named |
| R7.5 | not re-run (skipped as instructed) | n/a |
| R7.6 | deferred (D8) | BUG-115 |
| AC-07.4 | met | link and cited-path check; broken-link mutations killed |

### Honesty check (sampled against sources)

- Guide, "an explicit ask rule … prompts even in bypassPermissions, and dontAsk denies it": `claude-code-precedence.md:73,75`.
- Guide, "Cursor does not enforce a hook's ask" and "Codex lets the edit go ahead": `cursor-codex-hooks.md:32,96-97`.
- Guide, the Action's CI runs only if it does not push with `GITHUB_TOKEN`: `cloud-agents.md:33,72`.
- Guide, Copilot is covered by Layer 3: `cloud-agents.md:63,75`.
- Guide, the cloud docs do not name the two events: `cloud-agents.md:14`.
- README, "2.1.295 or later": `claude-code-hooks.md:72`.
- README, "12/17, five critical misses": `docs/hillclimb-log.md:9`.
- README, "85 guard / 24 lesson cases": 68+17 and 17+7.
- LIMITATIONS, "about 90 runs, $290": `hillclimb/program.md:64-68`.
- LIMITATIONS, five seed lessons: the fixture has 5 lines.
- LIMITATIONS, "count carries over": lines 106-107.
- Each commit's message since a6c9a57 matches the files and content of its diff, checked with `git show --stat` and a spot check of each named change. Sprint 6 commits: messages fit their diffs; CI run numbers not re-checked (no network).

### Proposed lessons

- When a test runs commands from a doc, give it a temp home for every command, not just the installer. Source: `scripts/dev/readme.test.mjs:72,109`.

---

### Evaluator bugs: what the main session did

By the standing rule (fix Minor bugs that change behavior before a first pull
request; defer message-only ones), BUG-113 and BUG-114 were fixed; both are test-only.
No second evaluator round: the sprint was already over its token budget (200.4k
against 180k). The checks below are the main session's own mutation runs, evidence and
not a grade.

- **BUG-113, fixed.** After the steps, the repository test asserts that the output of
  `npm run verify` holds `check-lessons: ok` and then `check-instructions: ok`, that
  `CLAUDE.md` includes `@lessons/team-lessons.md`, and that
  `.claude/skills/propose-lesson/SKILL.md` exists.
- **BUG-114, fixed.** One `tempHome()` gives both tests HOME, USERPROFILE and
  CLAUDE_CONFIG_DIR in the test's temp folder; every README command and the guard
  call run with it.
- **BUG-115, open until the handoff** (order of work, step 7): HANDOFF.md records R7.6
  as deferred.

| Mutation (README.md, restored after each) | Want | Got |
| --- | --- | --- |
| drop the hooks, settings, skill, register or CLAUDE.md import row (5 runs) | fail | fail, all 5 |
| `"verify": "node -e 0"` | fail | fail |
| add a command that exits 1 unless `os.homedir()` is under the test's temp folder | pass | pass |
| the same command, with the test at `e32d005` (before the fix) | fail | fail: "README command failed" |

**A commit message that was wrong.** `5fa3528` says "Mutations, all killed: each
copy-table row dropped". The script that ran then dropped only the hooks and settings
rows; the skill and import rows were never tried, and both survived (BUG-113). History
is not rewritten; this note and HANDOFF.md record it.

## CI evidence (main session, after the approved push), 2026-12-03

Pull request #10, run 47178270185 at `9896d32`. GitHub's merge state: `CLEAN`. The
required checks are `verify (windows-latest)` and `verify (ubuntu-latest)` (D6).

| Leg | Result | Time | Tests | Skipped | check-lessons, check-instructions | guard/dev, lessons/dev |
| --- | --- | --- | --- | --- | --- | --- |
| windows-latest | pass | 4m22s | 271 pass | 0 | ok, ok (17 instruction files) | 68/68, 17/17 |
| ubuntu-latest | pass | 45s | 259 pass | 12 | ok, ok (17 instruction files) | 68/68, 17/17 |
| macos-latest | pass | 53s | 262 pass | 9 | ok, ok (17 instruction files) | 68/68, 17/17 |

The four README tests ran on every leg; the skips are the platform-only tests that were
already skipped in sprint 6.
