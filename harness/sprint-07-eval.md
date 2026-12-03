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
