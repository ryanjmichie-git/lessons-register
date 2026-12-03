# Sprint 05 contract — User-level install (`kit/bin/install-guard.mjs`)

Date: 2026-12-02. Spec: `specs/04-user-install.md` (R4.7 edited). Branch: `feature/05-user-install`.
Status: approved by the maintainer on 2026-12-02, as written, with the nine design
decisions and the R4.7 edit below.

## Scope

An installer that registers the guard in the user's Claude Code settings, so it runs
in every folder, git or not (product goal G1). Instruction files outside repos
(`~/.claude/CLAUDE.md`, personal skills, workspace folders without git) are not seen
by a repo-level hook.

Decided before this contract (maintainer, 2026-12-02): the install merges the hook
only, with no ask rules and no Stop gate; it skips Cursor and R4.7 says so (ADR 0006);
BUG-089 goes into `docs/LIMITATIONS.md` and is fixed after this sprint, on its own
branch; the entry carries `"onFailure": "block"`.

Facts come from `docs/research/claude-code-user-install.md` (read 2026-12-02) and
`docs/research/claude-code-hooks.md` §4 and §10.

## Spec edit

R4.7 becomes: "**R4.7** Cursor: the installer does not wire Cursor. Cursor documents
user hooks (`~/.cursor/hooks.json`), but its `preToolUse` does not enforce "ask" and
documents no file path (ADR 0006). The installer's output says so."

## Design decisions

1. **Config folder.** `<--home>/.claude` when `--home` is given; else
   `$CLAUDE_CONFIG_DIR` when set (it moves every `~/.claude` path,
   `claude-code-hooks.md` §10); else `<os.homedir()>/.claude`. `--home` wins, so a test
   can never reach a real config.
2. **Copy.** `<config>/hooks/lessons-register/guard-instructions.mjs`, byte for byte
   from the installer's own folder. No hooks folder is documented
   (`claude-code-user-install.md` §1); `.claude/hooks/` is the docs' example and the
   template's folder. The guard asks on `.claude/hooks/**` and `.claude/settings.json`,
   so the copy and its entry are guarded by the copy itself. The subfolder keeps the
   kit from overwriting someone else's script and marks the kit's entry.
3. **Entry**, appended to `hooks.PreToolUse`:
   `{"matcher": "Edit|Write|NotebookEdit", "hooks": [{"type": "command", "command": "node", "args": ["<absolute copy path>"], "onFailure": "block"}]}`.
   An absolute path, because only `${CLAUDE_PROJECT_DIR}` and plugin variables are
   substituted (§2). `node` from `PATH`, as in the template (a pinned
   `process.execPath` breaks when Node is upgraded). `onFailure: "block"`: maintainer,
   2026-12-02; it needs Claude Code 2.1.295 or later, which the README says to install
   first.
4. **Which entry is the kit's.** Any command handler whose `args[0]` is the copy path.
   `--apply` removes those handlers (dropping a group left empty), appends the kit's
   group, and writes only if the result differs from the file. So a second run writes
   nothing, and an older kit entry is replaced, not doubled.
5. **Modes.** No flag: a dry run of the install (R4.1). `--apply`: install. `--remove`:
   uninstall, acting on its own (R4.4 read literally). `--apply` with `--remove`, an
   unknown flag, or `--home` without a value: usage, exit 1, nothing written.
6. **Writing.** JSON with 2-space indent and a final newline, key order kept; a leading
   UTF-8 BOM is dropped. Before any rewrite of an existing `settings.json`, it is copied
   to `settings.json.<timestamp>.bak` beside it, never over an earlier backup. No backup
   when the file did not exist or nothing changes. Backups are never deleted.
7. **Refusal (R4.5).** Not valid JSON, not an object, `hooks` not an object, or
   `hooks.PreToolUse` not an array: a message naming the file and the problem, exit 1,
   nothing written or copied.
8. **Remove.** Drops the kit's handlers, then any group, `PreToolUse` or `hooks` left
   empty; deletes the copy and its folder if empty. Apply then remove gives back the
   original object. Nothing installed: "nothing to remove", no write.
9. **Output.** Every mode prints the config folder (and where it came from), each
   action (copy new, updated or unchanged; settings created, entry added or unchanged;
   the backup path), the entry, a line if the file sets `"disableAllHooks": true`, and
   that Cursor is not wired (see `docs/LIMITATIONS.md`). Exit 0.

## Requirements and acceptance criteria covered

| ID | What "done" means for it | Test or eval that proves it |
| --- | --- | --- |
| R4.1 | No flag writes nothing and prints the plan | `kit/test/install-guard.test.mjs`: file listing of the temp home equal before and after; output names the copy, the entry and the backup |
| R4.2 | Copy, timestamped backup, entry merged, output | same file: copy byte-equal to `kit/bin/guard-instructions.mjs`; entry exact; backup bytes equal the original |
| R4.3 | A second `--apply` changes nothing | same file: settings bytes and mtime unchanged, no second backup, output says unchanged |
| R4.4 | Only the kit's entry and copy go; the backup stays | same file: a settings file with other hooks; apply, remove, deep-equal the original; copy gone; backups kept |
| R4.5 | Malformed settings refused, nothing written | same file: four shapes (bad JSON, an array, `hooks` a string, `PreToolUse` an object): exit 1, message, listing unchanged |
| R4.6 | `--home`; the tests never touch the real home | same file: every run passes `--home` and sets `HOME` and `USERPROFILE` to temp and unsets `CLAUDE_CONFIG_DIR`; a test that `CLAUDE_CONFIG_DIR` is used without `--home` and that `--home` beats it |
| R4.7 | Cursor skipped, said in the output | the spec edit; a test that the output names Cursor |
| AC-04.1 | Dry run, apply, merge, twice, remove, malformed, spaces | the tests above; temp home folder names contain spaces |
| AC-04.2 | README user-profile setup in three commands or fewer, Windows first | `README.md` section (clone; dry run; `--apply`) |
| AC-04.3 | README manual check, not run by this session | `README.md` bullet: after install, in a folder without git, ask Claude Code to edit CLAUDE.md and see the prompt |
| G1 end to end | The written entry runs as written | same file: spawn `command` and `args` from the written settings with no shell, PreToolUse JSON editing `<temp folder without git>/CLAUDE.md`, expect "ask" |

## Files

| Path | New or changed | Purpose |
| --- | --- | --- |
| `harness/sprint-05-contract.md` | new | this contract |
| `specs/04-user-install.md` | changed | R4.7 only |
| `kit/bin/install-guard.mjs` | new | the installer |
| `kit/test/install-guard.test.mjs` | new | R4.1 to R4.7, AC-04.1, end to end |
| `README.md` | changed | user-profile setup (AC-04.2), manual check (AC-04.3), needs Claude Code 2.1.295+ |
| `docs/LIMITATIONS.md` | changed | the user install: off under `disableAllHooks`, `allowManagedHooksOnly`, `--safe-mode`, in cloud sessions and when the settings file fails validation; the copy does not update itself (re-run `--apply`); spacing rewritten (backup kept); an agent can run `--remove` through the shell; Cursor not wired at user level. BUG-089. |
| `harness/sprint-05-eval.md` | new | evaluator report |

## Must pass at the end

- `npm run verify` green: every test, lessons/dev 17/17, guard/dev 68/68.
- No eval suite for spec 04 (product milestones: "—"). Guard and lessons dev unchanged.
- Holdout (evaluator, `--quiet`): guard 17/17, lessons 7/7.
- Graduates into `evals/gate.json`: no.

Evaluation: `evaluator` (budget 80k; past rounds counted 72k to 84k), then
`code-simplifier` (budget 30k) on PASS. No red-teamer: the guard does not change.

## Research needed first

None. Not found in the docs and handled by a decision: what Claude Code versions
before 2.1.295 do with `onFailure` (decision 3, the README); a UTF-8 BOM (decision 6).

## Out of scope

- BUG-089's fix (its own branch after this sprint).
- Ask rules and the Stop gate at user level; Cursor and Codex.
- Updating the copy when the kit changes (re-run `--apply`).
- This repo's own `onFailure` (after the Claude Code upgrade, handoff item 5).
- Running the manual check (a person does it); the README rewrite (sprint 7).

## Risks and open questions

- **Older Claude Code.** Before 2.1.295 the effect of the `onFailure` field is not
  documented; in the worst case the user settings file does not load. The README and
  LIMITATIONS say to upgrade first.
- **Live reload.** A hook added to user settings takes effect in running sessions
  (`claude-code-user-install.md` §5). The tests never touch the real home; this
  session does not run `--apply` for real.
- **Claude Code rewrites the file** (`/config`, `/model`); whether it keeps `hooks`
  untouched is not documented. A dry run shows whether the entry is still there.
- **Two guards in a repo with the project template:** both run and agree; about twice
  the latency.
- **Windows paths in JSON** carry escaped backslashes; tests use files, and commit
  messages with a backslash go through `git commit -F`.
