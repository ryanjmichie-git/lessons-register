# Sprint 02 contract — Guard hook (`kit/bin/guard-instructions.mjs`)

Date: 2026-12-02. Spec: `specs/02-guard-hook.md`. Branch: `feature/02-guard-hook`.
Status: approved by the maintainer on 2026-12-02, as written, with the design
decisions below. Decision 10: hook plus `ask` rules. Spec additions: the Claude Code
files and `.cursorrules` (yes); the Codex files (no, a known gap). After evaluator
round 3 (BUG-031, 036 and 038 all began with edit-tool writes into git's own files),
the maintainer approved a third fix round and a spec 02 row: a `.git` file, and any
file under `.git/`, ask. `CODEOWNERS` outside `.github/` stays with spec 06.

## Scope

Build `kit/bin/guard-instructions.mjs`, layer 1: a Claude Code PreToolUse hook that
asks a person before an edit to an instruction file lands, and denies an edit to the
lessons register or its config off a `lesson/*` branch. It works in any folder, git
or not. It goes now because the lesson check (layer 2) is merged, and the guard is
the only layer that stops an edit in a folder without git. The sprint also ships the
settings template that registers the hook, three ADRs, and the limits page entries
for what "ask" does in each permission mode.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R2.1 | `decide(ctx)` follows the decision table, including the `.lessons-register.json` rows (`9dd3383`). `lessonsPath` (default `lessons/team-lessons.md`), `copies`, `guardPath` and the config file resolve from the git root, or `cwd` outside git | dev G-01..G-29, G-35..G-45; tests: custom `lessonsPath`, a copy, each config-file row; proposed cases for the config file |
| R2.2 | `.` and `..` are resolved. On Windows (and macOS, decision 4) matching ignores case; `\`, `/` and mixed separators are accepted. Branch names are always case-sensitive | dev G-30..G-34; tests: mixed separators, `Lesson/x` denied, the Windows name forms of decision 5 |
| R2.3 | Exit 0. Ask and deny print `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":…,"permissionDecisionReason":…}}`; allow prints nothing. A deny reason (shown to Claude) says what to do instead; an ask reason (shown to the person) names the file and why it matters | `kit/test/guard-instructions.test.mjs`: CLI runs with stdin fixtures, exact JSON |
| R2.4 | Bad input gets "ask" with a reason; a crash, a timeout or a missing `node` blocks through `"onFailure": "block"` in the template (decision 9) | tests: empty stdin, bad JSON, an edit tool with no path, no `cwd`, a git error; `docs/decisions/0004-guard-bad-input.md` |
| R2.5 | `kit/templates/claude/settings.json` registers the hook in exec form: `"command": "node"`, `"args": ["${CLAUDE_PROJECT_DIR}/…/guard-instructions.mjs"]`, matcher `Edit\|Write\|NotebookEdit`, `"onFailure": "block"` | a test that reads the template and checks the form, the matcher and `onFailure` |
| R2.6 | The ADR decides hook plus permission `ask` rules (decision 10) | `docs/decisions/0005-guard-permission-rules.md`; a test that every `ask` rule in the template matches a path `decide` asks about |
| R2.7 | `docs/LIMITATIONS.md` has a table: what a hook "ask" does in default, acceptEdits, plan, auto, dontAsk, bypassPermissions and `claude -p`, marked "documented" (with the cite) or "not documented" | the limits page; `docs/research/claude-code-hooks.md` §5, §8 |
| R2.8 | Neither Cursor nor Codex is wired in this sprint (decision 12); the docs say which layers cover each | `docs/research/cursor-codex-hooks.md`; `docs/decisions/0006-guard-tools-wired.md` |
| R2.9 | `decide` under 5 ms per call; the CLI under 300 ms on Windows, git calls included | a test on `decide` over 1000 calls with a loose bound (not flaky); the CLI timed by hand (median of 20 runs), recorded in HANDOFF.md |
| AC-02.1 | Guard dev 45/45, critical 0 | `npm run evals -- --suite guard` |
| AC-02.2 | Guard holdout 17/17 | evaluator, `--quiet` |
| AC-02.3 | CLI tests: exact JSON for ask and deny, nothing for allow, reasons that say what to do instead | `kit/test/guard-instructions.test.mjs` |
| AC-02.4 | Bad-input behavior has tests and an ADR | as R2.4 |
| AC-02.5 | The hooks note cites input fields, decision values, permission modes and Windows shell behavior | `docs/research/claude-code-hooks.md` (done, `f0ea2d3`) |
| AC-02.6 | The Cursor/Codex note exists, and an ADR records what the kit wires | `docs/research/cursor-codex-hooks.md` (done); ADR 0006 |
| AC-02.7 | An ADR records the permission-rules-vs-hook decision | ADR 0005 |
| AC-02.8 | The R2.9 timings are measured and recorded | HANDOFF.md |
| AC-02.9 | Dogfood: this repo runs the kit guard instead of the lessons rule in `scripts/dev/protect-harness.mjs`, and `guard` joins `evals/gate.json` | the settings and gate edits, each approved by a person; `tests/dev-hooks.test.mjs` updated |
| AC-00.1, AC-00.2 | `kit/` still names no dev folder and imports only `node:` or relative modules | `tests/kit-rules.test.mjs` (already there) |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `specs/02-guard-hook.md` | changed (approved, done: `9dd3383`; more if additions are approved) | The `.lessons-register.json` rows; approved additions. |
| `docs/research/claude-code-hooks.md`, `cursor-codex-hooks.md`, `README.md` | new, changed (done: `f0ea2d3`) | Cited facts behind R2.3–R2.8. |
| `kit/bin/guard-instructions.mjs` | new | `decide(ctx)` and the CLI. The CLI runs only when the file is executed directly, so the eval runner's `import` does not read stdin. |
| `kit/test/guard-instructions.test.mjs` | new | R2.1–R2.6, R2.9, AC-02.3. |
| `kit/templates/claude/settings.json` | new | The PreToolUse entry and the `ask` rules. The Stop entry comes with sprint 3. |
| `docs/decisions/0004-guard-bad-input.md`, `0005-guard-permission-rules.md`, `0006-guard-tools-wired.md` | new | ADRs for R2.4, R2.6, R2.8. |
| `docs/LIMITATIONS.md` | changed | The R2.7 table, the shell-write gap, the guard's other limits. |
| `evals/proposed/2026-12-02-sprint-02.jsonl` and `.md` | new | Cases for the config file, approved additions and gaps found while building. A person promotes them. |
| `scripts/dev/protect-harness.mjs`, `tests/dev-hooks.test.mjs` | changed at AC-02.9 (asks first) | Drop the lessons rule. The holdout rule stays. |
| `.claude/settings.json` | changed at AC-02.9 (a person approves) | Register the kit guard. |
| `evals/gate.json` | changed (a person approves) | Add `guard`. |
| `harness/sprint-02-eval.md` | new (evaluator) | The grade. |
| `HANDOFF.md`, `NEXT_SESSION.md` | changed at close | Session record, with the R2.9 timings. |

## Must pass at the end

- `npm run verify` green.
- `npm run evals -- --suite guard`: `guard/dev: 45/45 pass | critical 0 | soft 0 | friction 0 | errors 0`.
- Holdout (evaluator, `--quiet`): 17/17.
- Graduates into `evals/gate.json`: yes.
- CI green on both systems for the sprint's pull request, if a push is approved.

## Research needed first

Done for this contract (`f0ea2d3`, two docs-researcher runs; the main session checked
the facts marked * against the live pages). What it changes in the build:

- **Output.** Exit 0 with JSON; `hookEventName` is required. The ask reason is shown
  to the person; the deny reason is shown to Claude. Empty stdout on exit 0 is "no
  decision" (R0.5 holds).
- **Failure.*** With `onFailure` unset, a crash, a timeout (default 600 s), an exit
  other than 0 or 2, or bad JSON lets the edit through. `"onFailure": "block"`
  (Claude Code v2.1.295 or later) makes each of those block.
- **Input.** Edit and Write send `file_path`, always absolute; NotebookEdit sends
  `notebook_path`, not promised absolute. On Windows paths arrive with backslashes.
  There is no MultiEdit. The matcher `Edit|Write|NotebookEdit` is a list of exact,
  case-sensitive names.
- **Windows.*** Exec form needs `command` to be a real `.exe`; `node.exe` is one.
- **Modes.** A hook "ask" is documented only for auto (it goes to the prompt; the
  classifier does not decide it). In `claude -p`, calls that need approval are
  denied. Default, acceptEdits, plan, dontAsk and bypassPermissions: not documented
  for a hook "ask". Explicit `ask` rules prompt in every mode, bypassPermissions
  included, and are denied in dontAsk.
- **Claude Code's own protected paths** include `.claude/`, `.mcp.json` and
  `.claude.json`: prompted in default and acceptEdits, sent to the classifier in auto,
  denied in dontAsk, allowed in bypassPermissions. CLAUDE.md and AGENTS.md are not
  on that list.
- **Subagents.** PreToolUse hooks fire for subagents' tool calls.
- **Cursor.*** Cursor's docs URLs now redirect to docs.grok.com ("Grok Build"). Its
  `preToolUse` accepts "ask" but does not enforce it, and the file-path field is not
  documented.
- **Codex.*** `PreToolUse` fires for `apply_patch`, with the patch text in
  `tool_input.command`. "ask" is unsupported: Codex marks the hook failed and the
  edit goes ahead.

## Design decisions

The spec does not settle these. Each is my recommendation; approving the contract
approves them.

1. **Row order.** The register, copy and config rows are checked before the
   instruction-file row (G-29: a copy under `.cursor/rules/` expects deny).
2. **Config paths.** `copies` and `guardPath` resolve like `lessonsPath`. With no
   `guardPath` set, the CLI passes its own file path.
3. **Matching** works on path segments anywhere in the path, not only relative to the
   repo (G-19..G-21 ask; G-39 `src/agents/` allows).
4. **Case.** Fold case on win32 **and darwin**: macOS disks ignore case by default,
   so `claude.md` there is CLAUDE.md. This goes past R2.2's wording (Windows only);
   the cost is friction on case-sensitive Mac volumes. Linux matches exactly.
5. **Windows name forms**, as pure string work in `decide`: strip a `\\?\` or `\\.\`
   prefix, the trailing dots and spaces of each segment, and a `::$DATA` suffix.
6. **Links and short names.** The CLI resolves the file, or its nearest existing
   folder, with `realpathSync.native`, and calls `decide` on both the given and the
   real path; the stricter answer wins. `decide` stays pure.
7. **CLI input.** It reads `file_path`, else `notebook_path`; a relative path resolves
   against `cwd`. It drops `GIT_DIR` and `GIT_WORK_TREE` from git's environment and
   makes one git call for the root and the branch. "Not a git repository" means
   outside git. Any other git error denies an edit to the register, a copy or the
   config, with the error in the reason; other rows do not need git.
8. **Edit tools** are Edit, Write and NotebookEdit. Any other tool is allowed.
9. **Bad input (R2.4): fail closed, gently.** Input the CLI cannot read, or an edit
   tool with no path, gets "ask" with a reason (the person confirms by hand). The
   template sets `"onFailure": "block"`, so a crash, a timeout or a `node` that cannot
   start blocks the edit with Claude Code's own error instead of letting it through.
10. **Permission rules vs hook (R2.6): ship both.** The template adds `ask` rules for
    the fixed project paths (CLAUDE.md, CLAUDE.local.md, AGENTS.md, the `.claude/`
    folders, settings, `.cursor/…`, `.github/…`). Reason: the docs say an `ask` rule
    prompts even in bypassPermissions, where Claude Code's own protection of `.claude/`
    is off and a hook "ask" is not documented. No rule for the register or the
    config: a rule cannot see the branch, and it would prompt on the approved
    `lesson/*` path. The hook stays the only guard for any folder outside the project.
    A test keeps the two lists in step.
11. **R2.7.** The table says "not documented" where the docs are silent. I propose a
    one-time manual check by a person (a temp folder, the template, one CLAUDE.md
    edit in default, acceptEdits and bypassPermissions), recorded in HANDOFF.md. No
    paid `claude -p` run without asking.
12. **Cursor and Codex (R2.8): wire neither now.** In both, "ask", the answer for most
    rows, is ignored and the edit goes through. Cursor documents no file-path field,
    and its docs now describe Grok Build (Grok support is a v1 non-goal). Codex would
    need an adapter that reads paths out of patch text. Layers 2 and 3 cover the
    register in both; instruction files there have no layer-1 cover, which goes in
    LIMITATIONS. ADR 0006 records this and a later deny-only Codex adapter as an option.

## Spec additions (decided 2026-12-02)

Research found files that tools load and the spec's table does not list. Each "add"
means: the instruction-file row (ask), a spec edit, and cases in `evals/proposed/`.
"Decided" is the maintainer's answer; the spec edit is in the same commit as this
contract.

| File | Who loads it | Recommended | Decided |
| --- | --- | --- | --- |
| `AGENTS.override.md` (any folder) | Codex, before `AGENTS.md` | add | no: a known gap |
| `.mcp.json` | Claude Code: starts MCP servers | add | yes |
| `.claude/output-styles/**` | Claude Code: instructions | add | yes |
| `.claude/workflows/**` | Claude Code: scripts that run | add | yes |
| `.claude/plugins/**` (user level) | Claude Code: plugins | add | yes |
| `~/.claude.json` | Claude Code: MCP servers, trust | add | yes, as `.claude.json` in any folder |
| `.codex/hooks.json`, `.codex/config.toml` (repo and user) | Codex: hooks, fallback instruction file names | add | no: a known gap |
| `.agents/skills/**`, `.codex/prompts/**` | Codex: skills, prompts | add | no: a known gap |
| `.cursorrules` | Cursor, legacy (secondary source only) | add | yes |
| Auto memory (`~/.claude/projects/*/memory/**`), `.claude/agent-memory/**` | Claude Code, and the agent writes them by design | skip: a limit, not a row | no: a limit |
| `keybindings.json`, themes, `.worktreeinclude` | Claude Code: config, no instructions | skip | no |
| `.grok/rules/**` | Grok (non-goal) | skip | no |
| Managed `CLAUDE.md`, `managed-settings.json` | Claude Code, admin folders | skip: CLAUDE.md is already "any folder"; managed settings need admin rights | no |

Not in the docs as a loading place: `.claude/hooks/`. It stays in the table, since hook
scripts run with the user's rights (G-45).

## Out of scope

- The Stop gate (spec 03, sprint 3); the propose-lesson skill and tool loading
  (spec 05, sprint 4); the user-level installer and user-level `ask` rules (spec 04,
  sprint 5); CODEOWNERS, the CI template and adding the config to R6.2's list
  (spec 06, sprint 6).
- Parsing shell commands (a non-goal). The docs state the gap.
- The handoff's housekeeping: adding P-evaluator-10 to `evals/proposed/`, relabelling
  P-evaluator-02 and 05, the `%TEMP%\lessons-eval-*` leak in
  `tests/eval-runner.test.mjs`, the first name in the first commit. Each can be its
  own small branch.
- No change to eval cases, the rubric or `hillclimb/program.md`.

## Risks and open questions

1. **Holdout was labelled against the old table.** Decisions 4 to 6 and every approved
   addition are bets. If a holdout case expects "allow" for a file this sprint now
   protects, it shows as friction; the evaluator reports the ID and a person decides.
2. **`onFailure` needs v2.1.295 or later.** What an older Claude Code does with the
   field is not documented. LIMITATIONS says so.
3. **Hook "ask" is undocumented in most modes** (decision 11). Until the manual check,
   LIMITATIONS says so plainly, and decision 10's rules are the documented backstop.
4. **Cursor now points at Grok Build docs.** Spec 02's Cursor rows still protect the
   files, but specs 04, 05 and 07 assume Cursor as a separate tool, and Grok support is
   a v1 non-goal. This needs a decision before sprint 4, not in this sprint.
5. **AC-02.1 says 45 cases.** Promoted cases change the count, and the spec number
   then needs an edit (a person approves).
6. **Overlap with this repo's dev rules.** `.claude/settings.json` already has `ask`
   rules for several of these paths. Precedence is deny > ask > allow, so the guard and
   the rules do not conflict; AC-02.9 removes only the lessons rule from the dev hook.
7. **`kit/` must not mention `specs/`, `evals/`, `harness/` or `scripts/dev`**
   (`tests/kit-rules.test.mjs`), so no reason or comment cites a spec path.
8. **Timing.** Decision 6 adds file-system calls to the CLI, and the git call cannot be
   skipped (copies are listed in the config at the git root). If the measured CLI
   time misses 300 ms, I report the numbers and the options before changing the design.
