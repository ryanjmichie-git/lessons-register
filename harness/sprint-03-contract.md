# Sprint 03 contract — Stop gate (`kit/bin/stop-verify.mjs`)

Date: 2026-12-02. Spec: `specs/03-stop-gate.md`. Branch: `feature/03-stop-gate`.
Status: approved by the maintainer on 2026-12-02, as written, with the twelve design
decisions below and the one-line spec 00 edit (config keys).

## Scope

Build `kit/bin/stop-verify.mjs`, layer 2's trigger: a Claude Code Stop hook that runs the adopter's verify command and blocks the turn from ending while it fails. Without it, the lesson check runs only when someone types the command. It goes now because layers 1 (guard) and 2 (lesson check) are merged, and this hook is what makes layer 2 run on every turn. It starts from `scripts/dev/stop-gate.mjs` and fixes three faults in it that would surface in an adopter's repo.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R3.1 | Command: `verify` from `.lessons-register.json`, else `npm run verify` when `package.json` has `scripts.verify` (decision 3). Timeout: `verifyTimeoutSeconds`, default 300. Bad config handled per decision 2 | tests: config command, default through npm, no verify script, bad config (4 shapes) |
| R3.2 | Failure prints `{"decision":"block","reason":…}`, exit 0: the command, a line saying not to weaken, skip or delete the check, and the last 4,000 characters of output (stdout and stderr in arrival order) | tests: exact JSON keys; 10,000-character output is cut to its tail |
| R3.3 | Skip when HEAD and the working tree match the last pass (decision 6). State lives in a folder that ignores itself (decision 7) | tests: skip; runs again after a tracked edit, an untracked file's content edit, a binary edit; `git status` stays clean after a run in a repo with no `.gitignore`; no git means always run |
| R3.4 | 3 identical failures in a row end the turn with a `systemMessage` that says the repo is red (decision 8); `stop_hook_active` resets the per-turn cap of 8 (decision 9); never loops | tests: 3 identical with changing timings; a different failure resets; 8 changing failures in one chain end it; `stop_hook_active: false` resets the chain |
| R3.5 | One log line per run. The command runs through the platform shell (`ComSpec` on Windows, `/bin/sh` elsewhere); a timeout kills the whole process tree (decision 5) | tests: log line per run; `npm run verify` through the shell (CI runs both systems); timeout with a sleeping grandchild that is gone afterwards |
| R3.6 | Template Stop entry in exec form: `node` + `${CLAUDE_PROJECT_DIR}/.claude/hooks/stop-verify.mjs`, `timeout: 600`, no matcher, no `onFailure` | test reads the template |
| AC-03.1 | The six named cases plus the decisions' cases above | `kit/test/stop-verify.test.mjs` |
| AC-03.2 | Docs say how to avoid running verify twice when a user-level Stop hook already does it | `docs/stop-gate.md` |
| AC-03.3 | After AC-03.1 passes, a person decides whether this repo switches to the kit gate; recorded in HANDOFF.md | HANDOFF.md |
| AC-00.1, 00.2, R0.3 | `kit/` names no dev folder, imports only `node:`; works with spaces in paths | `tests/kit-rules.test.mjs`; temp repos under a folder with a space |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `docs/research/claude-code-stop-hook.md`, `docs/research/README.md` | new (done), changed (index row) | Cited facts behind R3.2–R3.6 and AC-03.2. |
| `specs/00-product.md` | changed (one line, approved with this contract) | Config keys add `verifyTimeoutSeconds` (spec 03) and `guardPath` (spec 02). |
| `kit/bin/stop-verify.mjs` | new | The hook. Runs only when executed directly. |
| `kit/test/stop-verify.test.mjs` | new | AC-03.1, R3.6. |
| `kit/templates/claude/settings.json` | changed | The Stop entry. |
| `docs/stop-gate.md` | new | How it runs, config keys, the hook-timeout rule, avoiding a double run (AC-03.2). Spec 07 may fold it into the README. |
| `docs/LIMITATIONS.md` | changed | Stop gate limits (below). |
| `harness/sprint-03-eval.md` | new (evaluator) | The grade. |
| `HANDOFF.md`, `NEXT_SESSION.md` | changed at close | Session record, the skip-path timing, the AC-03.3 decision. |
| At AC-03.3 only, if approved: `.claude/settings.json`, `scripts/dev/stop-gate.mjs` (removed), `.claude/verify` (removed), `tests/dev-hooks.test.mjs`, `KICKOFF.md`, `docs/decisions/0002-dev-guards.md`, `docs/BEST-PRACTICES.md` | changed | Point this repo's Stop hook at `kit/bin/stop-verify.mjs`; drop the dev gate and its tests. |

## Must pass at the end

- `npm run verify` green, `kit/test/stop-verify.test.mjs` included.
- Eval suite: none for this spec (spec 00 lists sprint 3 as unit tests only). `guard/dev` 45/45 and `lessons/dev` 17/17 unchanged.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7, as regression.
- Graduates into `evals/gate.json`: no (no suite).
- CI green on both systems for the sprint's pull request, if a push is approved.

## Research needed first

Done: `docs/research/claude-code-stop-hook.md` (docs-researcher). The main session checked the six facts the design depends on word for word against the live hooks page: the 8-continuation cap and its reset on tool calls; `onFailure` has no effect on Stop; a timed-out hook's output is discarded; the same handler in two settings files runs once (what "the same" means is not defined); `stop_hook_active` is true when Claude is already continuing because of a stop hook; matching hooks run in parallel. What it changes in the build:

- **Output.** `decision: "block"` + `reason` goes to Claude, and the turn continues. `systemMessage` is "shown to the user"; Claude is not said to see it. Whether it works together with `decision` is not documented, so the gate never prints both.
- **Cap.** Claude Code ends the turn after 8 blocks in a row, but the count resets every time Claude calls a tool. A fix loop where Claude edits files every round is therefore never capped by Claude Code (decision 9).
- **Failure.** A crash, a timeout, or an exit code other than 0 or 2 lets the turn end, and `onFailure` cannot change that for Stop. A timed-out hook's output is discarded, so the hook's own `timeout` must stay above `verifyTimeoutSeconds`.
- **Fires.** Stop does not run after a user interrupt or an API error (`StopFailure` runs instead). It takes no matcher. Under `claude -p`: not documented.
- **Folders.** `CLAUDE_PROJECT_DIR` is the project root where the session started. The stdin `cwd` follows `cd` and worktrees.
- **Node.** `shell: true` runs `ComSpec` (cmd.exe) on Windows. Spawning `npm.cmd` without a shell throws EINVAL (secondary source). The `timeout` option kills only the direct child; whether grandchildren are killed is not documented.

## Design decisions

The spec does not settle these. Each one is my recommendation; approving the contract approves it.

1. **Root and config.** Start folder: `CLAUDE_PROJECT_DIR`, else stdin `cwd`, else the process's working directory. Root: the git top level of that folder, else the folder itself (the same rule as the guard, R2.1). Config keys read: `verify` (a non-empty string) and `verifyTimeoutSeconds` (a finite number above 0); other keys are ignored. Verify runs in the root.
2. **Bad config: no block.** If the config cannot be parsed, is not an object, or has a `verify` or `verifyTimeoutSeconds` of the wrong type, nothing runs. The turn ends with a `systemMessage` naming the problem, and the log records it. It never counts as a pass. Reason: Claude cannot fix the file (the guard denies it off `lesson/*`), so blocking would only burn continuations.
3. **No verify command: idle.** With no `verify` in the config and no `scripts.verify` in `package.json` (or no `package.json`, or one that cannot be parsed), nothing runs. A `systemMessage` says the gate is idle and how to set it up. Reason: blocking would push Claude to add a weak `verify` script just to get past the gate. R3.1 does not cover this case.
4. **Run.** `spawn(command, { shell: true, cwd: root })`, with stdout and stderr collected into one buffer in arrival order. Before any spawn, set `NoDefaultCurrentDirectoryInExePath=1` in the process (lesson from BUG-046), so a `git.exe` or `npm.cmd` in the repo is not run in place of the real one. git runs without `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE`, as in the guard.
   *Changed after evaluator round 1 (BUG-053, maintainer's decision, 2026-12-02):* the variable stays for the gate's own git calls only. Verify starts without it, so on Windows it finds a script in the repo root by its bare name, as a cmd window does. Nothing is lost: verify runs the repo's own code by design.
5. **Timeout kills the tree.** On Windows: `%SystemRoot%\System32\taskkill.exe /pid N /T /F`. Elsewhere: the command starts in its own process group, and the whole group is killed. A timeout is a failure whose reason says "did not finish in N s" and includes the output so far. A test proves it with a grandchild that sleeps 60 s and must be gone afterwards.
6. **Fingerprint for the skip.** A sha256 over: the command and timeout; `git rev-parse HEAD`; `git status --porcelain -z --untracked-files=all`; `git diff HEAD --binary`; and the content hashes of untracked files (`git ls-files -z --others --exclude-standard`, piped to `git hash-object --stdin-paths`). The dev gate misses edits to files git doesn't track yet and to binary files. No git, an unborn HEAD or any git error means no fingerprint, so verify always runs.
   *Correction during the build (2026-12-02):* the dev gate does catch binary edits. `git diff HEAD` prints the new content's hash in its `index` line, so `--binary` is not needed and is not used. A mutation that dropped it failed no test, and a scratch repo showed the line changing. The miss on the contents of untracked files is real (mutation B3).
   *Changed after evaluator round 3 (BUG-049, 058 and 063, maintainer's decision, 2026-12-02):* when the index holds a submodule, there is no fingerprint and verify runs at every stop. Three rounds found a git setting (`submodule.<name>.ignore`, `status.showUntrackedFiles`, `diff.ignoreSubmodules`) that hid a change inside a submodule from `status` or `diff`. The per-setting workarounds from rounds 1 and 2 are removed. This third fix round was approved past `/sprint`'s limit of two.
7. **State that ignores itself.** State goes in `.claude/logs/stop-verify.json` and the log in `.claude/logs/stop-verify.log` (ISO time, result, seconds, `stop_hook_active`). The gate writes `.claude/logs/.gitignore` containing `*` when it is missing, so the folder stays out of `git status` with no adopter edit. Without that, the gate's own log line would change the fingerprint and the skip would never fire. State that cannot be read counts as empty.
8. **"Identical" ignores numbers.** Two failures match when their output tails match after every run of digits is replaced with `#`. That removes timings, line numbers and PIDs. Three in a row ends the turn with `systemMessage`: "`<command>` failed 3 times in a row with the same output. The repo is red; fix it next turn." The count carries over between turns, as in the dev gate, and resets on a pass or a different failure.
9. **A per-turn cap of 8 ("never loop").** The gate counts its own blocks in one chain: the count resets when `stop_hook_active` is false and goes up by one for each block. When it reaches 8, the next failure ends the turn with a `systemMessage` that the repo is still red. Reason: Claude Code's cap resets on every tool call, and decision 8 cannot match output that holds random temp-folder names. 8 is a constant, not a setting, and matches Claude Code's documented default.
10. **Bad stdin** still runs the gate, treating `stop_hook_active` as false (as in the dev gate). A pass, a skip or an idle run prints nothing except the `systemMessage` cases. `decision` and `systemMessage` never appear in the same output.
11. **Template.** `{"hooks":[{"type":"command","command":"node","args":["${CLAUDE_PROJECT_DIR}/.claude/hooks/stop-verify.mjs"],"timeout":600}]}`. No `matcher` (Stop ignores it) and no `onFailure` (it has no effect on Stop). `docs/stop-gate.md` says to keep `timeout` above `verifyTimeoutSeconds`.
12. **AC-03.2 content.** Hook entries merge across settings levels. The same handler runs once, but the docs do not define "the same", and different scripts both run, in parallel. A user-level gate plus this one would run verify twice at the same time and race on one state file. The page says: keep one, and check with `/hooks`.

## Out of scope

- The user-level install (spec 04); Cursor and Codex Stop equivalents (spec 05); the CI template and CODEOWNERS (spec 06); the README and the full docs (spec 07).
- A lock against two gates running at once (docs only, per AC-03.2); `SubagentStop`.
- Handoff carry-overs: promoting the proposed cases, `onFailure` in this repo after the Claude Code upgrade, the manual "ask" checks, the `%TEMP%` leaks.
- No change to eval cases, the rubric, `evals/gate.json` or `hillclimb/program.md`.

## Risks and open questions

1. **Decisions 2, 3 and 9 go past the spec's wording.** If you want the spec read literally, say which one: block on bad config, block on a missing verify script, or rely on the identical-failure rule alone.
2. **The gate is not a security boundary.** Verify's own code (`package.json` scripts, tests) can be edited by the agent; CI (layer 3) is the backstop. LIMITATIONS says so.
3. **`systemMessage` on Stop** is documented as "shown to the user" in general, not for Stop in particular. Claude does not see it, so the next turn starts without knowing the repo is red unless the person says so. A one-time check in a real session is added to the manual list.
4. **Tree kill on Windows** has not been tried under `cmd.exe` + `npm` + `node --test`. The timeout test will show it; if `taskkill` misbehaves, I stop and report before changing approach.
5. **Worktrees and `cd`.** Verify runs at the project root where the session started, not in a worktree Claude entered later. LIMITATIONS says so.
6. **Ignored files** (`.env`, build output) are not in the fingerprint, so a change to them alone does not re-run verify. LIMITATIONS says so.
7. **`claude -p`:** whether Stop fires there is not documented. LIMITATIONS says so.
