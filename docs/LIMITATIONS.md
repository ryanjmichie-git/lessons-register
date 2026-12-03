# Limitations

What the kit does not do, and what is not proven yet, in three parts:

- **By design:** limits the kit chose, and what each choice gives up.
- **Real constraints:** limits set by the tools and platforms the kit runs on.
- **Not yet verified:** claims that no test or live run has confirmed.

For the short version, read [GUARDING-INSTRUCTION-FILES.md](GUARDING-INSTRUCTION-FILES.md).

## By design

Lesson check (`kit/bin/check-lessons.mjs`):

- **It does not stop an edit; it fails the run.** The check runs inside your verify
  command, so the Stop gate and CI fail. Stopping the edit itself is the guard hook's
  job (layer 1).
- **A lesson committed straight to the base branch passes.** On `main` itself, the
  difference from the merge base is empty. Only the guard hook and branch protection
  (layers 1 and 3) stop a direct commit.
- **Local git state can still fool a local run.** If an agent moves the local base
  branch (`git branch -f main HEAD`), or a branch sets `baseBranch` to its own name,
  a committed edit passes on that machine. CI compares with
  `origin/$GITHUB_BASE_REF`, which the branch cannot move, so the pull request
  still fails.
- **`GITHUB_HEAD_REF` is trusted when it is set**, as spec 01 asks. A local run with
  `GITHUB_HEAD_REF=lesson/x` skips the branch rule.
- **Only lines that start with `- ` or `* ` are lessons.** A `+ ` bullet, a numbered
  item or a dash followed by a tab is not counted, so it skips the source rule and
  the 40-lesson cap.
- **The source rule checks form, not truth.** Links are not opened. An 8-digit date,
  or a word made only of the letters a–f such as `defaced`, passes as a commit hash.
- **Line endings do not count as a change.** A file that differs only in CRLF
  versus LF passes.
- **The root must be the repository's top folder.** Run in a subfolder, the check
  fails with one line. It finds the repository from that folder, as CI does, and
  ignores `GIT_DIR` and `GIT_WORK_TREE`. Paths in `.lessons-register.json` are
  relative to that folder: an absolute path, one that leads outside the repository,
  one that ends with a slash or one with a colon fails with one line.

Guard hook (`kit/bin/guard-instructions.mjs`):

- **It sees the file-edit tools, not shell commands.** `echo >> CLAUDE.md`, or a
  harmless write followed by `mv notes.md CLAUDE.md`, goes past it. In a repo, the
  lesson check and CI catch shell writes to the register; for other instruction
  files, and outside a repo, only recovery (git, or a file-history tool) helps.
- **It is wired into Claude Code only** (ADR 0006). In Cursor and Codex a hook "ask"
  is ignored and the edit goes ahead, so the kit does not wire the guard there. The
  register is still covered by CI; instruction files edited by those tools are not
  covered before the edit.
- **Some files agents load are not protected.** Auto memory
  (`~/.claude/projects/*/memory/`) and `.claude/agent-memory/`, which agents write by
  design; files a CLAUDE.md pulls in with `@path`; files Codex reads under the
  fallback names set in `project_doc_fallback_filenames` (`docs/research/tool-loading.md`
  Q8); a `CODEOWNERS` at the repo root or in `docs/`; managed settings, Codex's
  system files in `/etc/codex/` or `%ProgramData%\OpenAI\Codex\`, and Codex hooks in a
  plugin's `hooks/hooks.json` or in the managed `requirements.toml` unless they sit
  under a `.codex/` folder (`docs/research/cursor-codex-hooks.md` §4a); and everything under a
  `CLAUDE_CONFIG_DIR` that is not named `.claude`, or a `CODEX_HOME` that is not named
  `.codex`.
- **git commands are not judged.** Edits to files under `.git/`, to a `.git` file, and
  inside any other gitdir (a bare repo, `--separate-git-dir`) ask. But `git switch`, `git config` or a hook installed with `git config core.hooksPath`
  run through the shell, which the guard does not see. Switching to a `lesson/*`
  branch is how the design lets the register change; the pull request is the check.
  In a repo, the lesson check still fails a register edit made off a `lesson/*` branch.
- **The user's git config is not guarded.** A Write to `~/.gitconfig` or
  `~/.config/git/config` is allowed. It can set `core.hooksPath` (code that runs on a
  later git command) or make git refuse to work. They are among Claude Code's own
  protected paths: it prompts in default and acceptEdits, lets its classifier decide
  in auto, denies in dontAsk and allows in bypassPermissions
  (`docs/research/claude-code-hooks.md` §8). A git that refuses to work makes the
  guard deny the register, not allow it.
- **Names match wherever they are.** A `.claude/skills/` folder inside
  `node_modules`, or any `CLAUDE.md`, asks too. Every file under a `.codex/` folder
  asks, `~/.codex/` included, whatever it is, not only Codex's config and hooks.
- **Case.** On Windows and macOS, names match whatever their case (and on macOS,
  whatever their Unicode form), because those disks ignore case by default. On a
  case-sensitive Mac volume, `claude.md` asks although it is a different file. On
  Linux, names match exactly, even on a folder that ignores case (WSL on `/mnt/c`, or
  ext4 with casefold): there a case variant such as `Lessons/Team-Lessons.md` opens
  the register and passes the guard. In a repo, the lesson check still sees the
  register change. A file system's own case table can differ from Unicode in rare
  letters; those are not tested.
- **Links.** The guard judges both the path it is given and the real path (symbolic
  links, junctions and 8.3 short names resolved), and keeps the stricter answer. A
  hard link to CLAUDE.md under another name is not seen. On Windows, once `.` and `..`
  are resolved (first, as Windows does, so `.:x\..` cancels out), a path part with a
  stream or type after a colon is judged as the name before it: `.codex::$INDEX_ALLOCATION`
  opens the `.codex` folder, and a named stream such as `CLAUDE.md:notes` asks (and on
  the register, is denied off a `lesson/*` branch) although it is not the file's content.
- **A copy of the register named like an instruction file** (a copy called `AGENTS.md`)
  is allowed by the hook on a `lesson/*` branch, as the register is, but the
  template's `ask` rule for that name still prompts.

Stop gate (`kit/bin/stop-verify.mjs`):

- **It is not a security boundary.** The guard protects `.lessons-register.json`, so
  the configured `verify` command cannot change off a `lesson/*` branch without a
  person. But the code verify runs (`package.json` scripts, the tests) is ordinary
  code the agent can edit. So are the gate's state and log in `.claude/logs/`, which
  git ignores: a state file written to match a red tree makes the gate skip, and
  nothing shows in `git status` or a diff. CI runs verify again before merge (layer 3).
- **It lets a red turn end.** After the same failure 3 times in a row (numbers
  ignored), or after 8 blocks in one turn, the turn ends with a message to the person
  that the repo is red. The next turn starts without Claude being told, unless the
  person says so. The count of identical failures carries over: if a later turn ends
  on the same failure, the gate lets it end without a block
  (`kit/test/stop-verify.test.mjs`, "the count carries over to the next turn").
- **A config it cannot use, or no verify command, does not block.** It runs nothing
  and tells the person at each stop. Claude cannot fix the config off a `lesson/*`
  branch, and a block would push it to add a weak `verify` script.
- **The skip sees what git sees.** Verify is skipped when HEAD, the index and the
  working tree (untracked files' contents included) match the last pass. A change git
  does not report does not run verify again: a file git ignores (`.env`, build
  output); a file marked with `git update-index --assume-unchanged` or
  `--skip-worktree`, or marked that way by `core.ignoreStat`; an edit that a clean
  filter in `.gitattributes` removes before git compares; or a change a
  `core.fsmonitor` hook fails to report. In a repo with submodules, verify is never
  skipped: `.gitmodules` and git config decide what git reports about a submodule, so
  there is nothing safe to compare, and verify runs at every stop.
  Under `core.autocrlf` or a `.gitattributes` line-end rule, git compares tracked
  files with their line ends normalized: once a tracked file shows as changed, a
  further edit to its line ends alone looks the same and is skipped. (Untracked files
  are hashed as they are on disk.)
- **It checks the project the session started in.** Verify runs in the top folder of
  `CLAUDE_PROJECT_DIR`. In a worktree Claude enters later, or after a `cd` into
  another repo, the gate still checks the first project.

User-level install (`kit/bin/install-guard.mjs`):

- **The hook only.** It adds the guard's PreToolUse entry to the user's settings, not
  the template's `ask` rules and not the Stop gate. Those stay per repo.
- **The copy does not update itself.** After you update the kit, run `--apply` again;
  it replaces the copy and the entry.
- **It rewrites `settings.json` in its own spacing** (2 spaces, key order kept, a
  leading byte-order mark dropped). The backup beside it holds the file as it was.
  `--remove` leaves the `hooks` folder it made, empty.
- **Cursor is not wired at user level** (R4.7, ADR 0006). Cursor documents user hooks
  in `~/.cursor/hooks.json`, but its `preToolUse` does not enforce "ask".
- **It runs from the shell, which the guard does not see.** An agent that runs
  `install-guard.mjs --remove`, or changes `settings.json` with a shell command, goes
  past it. An Edit or Write to the settings file or to the copy asks, since both sit
  under paths the guard protects.
- **The entry names an absolute path.** If the copy is deleted by hand, every edit is
  blocked (with `"onFailure": "block"`, a hook that fails blocks); use `--remove`. If
  `CLAUDE_CONFIG_DIR` changes later, the entry stays in the old folder's settings,
  which Claude Code no longer reads; run `--apply` again.
- **Another spelling of the config folder adds a second entry.** The kit's entry is
  found by its path, without case on Windows and macOS. Through a junction, a symbolic
  link, an 8.3 short name, `\\?\` or `\\localhost\C$`, `--apply` adds a second entry for
  the same copy, and `--remove` takes out only the entry in its own spelling. It keeps
  the copy while any entry left may run it, that is, runs a path ending in
  `hooks\lessons-register\guard-instructions.mjs`, and names that entry. A hook of your
  own whose path ends that way keeps the copy too; delete the copy by hand then. Until
  the second entry is out, the guard runs twice on each edit. If the copy was deleted
  by hand and an entry left with `"onFailure": "block"` still names it, `--remove` says
  every edit is blocked and exits 1.

Loading the lessons (`kit/bin/sync-lessons.mjs`, the AGENTS.md block, the skill):

- **Only the top folder's AGENTS.md and AGENTS.override.md carry the block.** Codex
  reads `AGENTS.override.md` in place of AGENTS.md (`docs/research/tool-loading.md`
  Q8), so a root override needs the block too. Cursor and Codex also read AGENTS.md in
  subfolders, and Codex the override there too; sync does not write those and the
  check does not compare them.
- **A repo with no AGENTS.md is not checked for the block,** and sync does not create
  one: Cursor and Codex then do not see the lessons. Deleting the whole AGENTS.md
  passes the check. The edit tools cannot delete a file, and a shell `rm` goes past
  the guard, so only the diff in review shows it. Codex then reads a fallback file
  name from the user's own config, if one is set (`project_doc_fallback_filenames`,
  Q8); the check does not look at it.
- **A register line that holds the block's marker text fails the check** while an
  AGENTS file needs the block, since the block could not be told apart; reword the
  line. With no AGENTS file the line is harmless.
- **The block is the register's text, verbatim.** Text around it can change on any
  branch. The block itself only ever matches the register, so changing a lesson there
  fails until the register says the same, and the register changes only on a
  `lesson/*` branch.
- **A copy is verbatim too.** A copy that needs other text, such as a Cursor `.mdc`
  rule with frontmatter, cannot be a configured copy; Cursor reads the AGENTS.md block.
- **Codex gets no skill from the kit.** Codex reads skills only from `.agents/skills/`
  (`docs/research/tool-loading.md` Q9); the kit ships the skill to `.claude/skills/`,
  which Claude Code and Cursor load. A Codex user can copy the folder to
  `.agents/skills/`; Cursor then lists the skill twice.
- **The skill's duplicate and conflict checks are the model's judgment.** The lesson
  check enforces the source rule, the 40-lesson cap and the branch rule; nothing in
  code compares the meaning of two lessons.

## Real constraints

Lesson check:

- **It needs git history.** With no base branch, it fails (ADR 0003). A repo whose
  base branch is not `main` needs `baseBranch` in `.lessons-register.json`, and CI
  needs `fetch-depth: 0`. In a folder without git, it fails when a register exists.
- **The register must be UTF-8 text.** A register that is not valid UTF-8, or that
  holds a NUL byte (UTF-16, for example), fails with one line that says so. A
  register stored through a git filter or `working-tree-encoding` always counts as
  changed: the check compares the file on disk with the stored copy, byte for byte,
  apart from line endings.
- **A protected file that is a symbolic link always counts as changed.** git stores
  the link's target path; the check reads the file the link points to.
- **A `lessonsPath` that names no file protects nothing.** The typo is not reported;
  the ok line shows `0 lessons`, and no copy or AGENTS.md block is compared. A
  `copies` path that names no file fails: that copy does not match the register.
- **Path case and short names.** On Windows, a configured path whose case differs
  from the file's name, or an 8.3 short name such as `TEAM-L~1.MD`, is reported. For a
  file that exists, sync writes nothing until the configured name is the file's own.
  A copy that does not exist yet is not checked before sync first writes it: with
  `DOCS/new.md` configured and a `docs/` folder, the file lands as `docs/new.md`, and
  two copies that differ only in case (`c.md`, `C.md`) are written to one file. The
  check then reports the file's own name, and sync writes nothing more until it is
  fixed.
  On Linux it names a different file, so the check finds no register and prints
  `0 lessons` in its ok line. A variant of a protected name
  (`Lessons/Team-Lessons.md` beside `lessons/team-lessons.md`, or `docs/équipe.md`
  beside `docs/Équipe.md`) fails once it is staged or committed. Names match by
  Unicode case and NFC form; a file system's own case table can differ from Unicode
  in rare letters, and those are not tested. While a variant is only an untracked
  file on a disk that tells case apart, the check does not see it.

Guard hook:

- **A crash lets edits through on older Claude Code.** The template sets
  `"onFailure": "block"`, which needs Claude Code v2.1.295 or later. What older
  versions do with the field is not documented; by default a hook that crashes,
  times out or cannot start lets the edit go ahead (ADR 0004).
- **On Windows, `node` must be a real `node.exe` on `PATH`.** The hook runs in exec
  form, with no shell, so a `.cmd` shim does not work.
- **Broken input asks.** Input the guard cannot read, or a `.lessons-register.json`
  it cannot read or parse, makes every edit ask until it is fixed (ADR 0004). The
  register at its default path stays denied off a `lesson/*` branch meanwhile; a
  register or copy at a configured path is protected only through "ask".
- **When git cannot read a repo** (for example "dubious ownership"), the register and
  the config are denied, with git's error in the reason, until git works there.
- **An edit to the settings takes effect at once.** Once a person allows an edit
  that removes the hook, the rest of that session is unguarded.
- **Cloud sessions.** In Claude Code cloud threads in a project, the docs say a
  repository's `.claude/settings.json` hooks do not apply; only CI covers them.
- **Speed.** On Windows the hook adds about 70 ms to each file edit in a repo, and
  about 50 ms outside one, git calls included (median of 20 runs on Windows 11,
  2026-12-02). A file inside a repo that sits in another repo takes one more git call.
- **Device paths to a share ask "could not decide"** (BUG-089,
  `harness/sprint-04b-eval.md`, round 3). On Windows, an edit to any file through
  `\\?\UNC\...`, `\\.\UNC\...` or `\\?\GLOBALROOT\Device\Mup\...` gets the guard's
  fail-closed "could not decide" ask: for the register, ask instead of deny; for an
  ordinary file, ask instead of allow. Node reads these as a share named `UNC` (or
  `GLOBALROOT`), so the guard's walk up the folders climbs past the real share and a
  lookup fails. A fix that rewrote `\\?\UNC\` to `\\` was tried and reverted: it let
  five spellings with `..` or a doubled separator write the register (sprint 05b).
- **Some device-path stops are accidental.** For a device path (`\\?\...`, `\\.\...`),
  `decide()` alone allows some spellings of the register, such as `\\.\UNC\..\C:\...`
  and `\\?\\C:\...`; the hook stops them through its real-path lookup or a lookup that
  fails, not through a rule. All 36 device spellings of the register tried on
  2026-12-03 were stopped (`harness/sprint-05b-contract.md`, "Outcome"); one not yet
  tried could get through.

Stop gate:

- **Stop does not always fire.** Not after the person interrupts a turn, and not
  after an API error (`StopFailure` runs instead). Whether it fires under `claude -p`
  is not documented (`docs/research/claude-code-stop-hook.md` §4).
- **A crash or a hook timeout ends the turn.** `onFailure` has no effect on Stop, and
  Claude Code drops the output of a hook that reaches its `timeout` (§5). Keep the
  hook's `timeout` (600 in the template) above `verifyTimeoutSeconds` (default 300).
- **Two Stop gates run verify twice.** A user-level Stop hook and this one both run,
  in parallel, and two copies of the gate share one state file (§6). See
  `docs/stop-gate.md`, "Run verify once, not twice".
- **A timeout stops the process tree, not every process.** On Windows the gate runs
  `taskkill /T /F` on the shell; elsewhere it kills the shell's process group. The
  test covers a child that holds verify's output open. A process that verify detaches
  on purpose (its own group, or a parent that has already exited) may survive; that
  is not tested.
- **Output after the shell exits is cut off.** The shell's exit code decides; the gate
  reads output for one more second, then stops. A process verify left running keeps
  running, and what it prints after that second is not in the block reason.
- **One `verify` string, two shells.** It runs in `cmd.exe` on Windows and `/bin/sh`
  elsewhere, as typed in a terminal there. `./check.sh` does not run in `cmd.exe`, and
  `.\check.cmd` does not run in `/bin/sh`; a team on both systems needs a command both
  understand, such as an npm script.
- **The log grows.** `.claude/logs/stop-verify.log` gains one line per stop and is
  never trimmed.
- **The gate's own files can switch it off for a stop.** If `.claude` or
  `.claude/logs` resolves to a folder outside the repo, or `.gitignore`, the state
  file or the log in `.claude/logs` is a folder, a link or a hard link, the gate runs
  nothing and tells the person (a link to a folder inside the repo is fine). If the
  state file cannot be written after a red verify (locked by another process, or
  swapped while verify ran), the turn ends with a "repo is red" message instead of a
  block. These paths are checked once, before verify runs; a link that appears while
  verify runs is not seen. As with the state file itself, this takes the shell, which
  the guard does not see.

User-level install (`docs/research/claude-code-user-install.md` §3 to §5):

- **User hooks can be off.** `"disableAllHooks": true` in the user's settings (the
  installer says so when it sees it there), or in a project's settings or
  `--settings`, which the docs show taking precedence over the user's for this key;
  `allowManagedHooksOnly` in managed settings; `claude --safe-mode`; and Claude Code
  cloud sessions, which do not read the user's settings. Then the guard does not run.
- **A settings file that fails validation does not load**, hooks included. An
  interactive session shows a dialog; `claude -p` skips the file.
- **Older Claude Code.** The entry sets `"onFailure": "block"`, which needs v2.1.295 or
  later. What older versions do with it is not documented; at worst the whole user
  settings file would not load. Upgrade first.
- **Claude Code rewrites the user's `settings.json`** when a user setting is saved
  (`/config`, `/model`). Whether it keeps the hook entry is not documented; a dry run
  shows whether the entry is still there.
- **In a repo that also has the template's hook, both run,** so each edit waits for
  two guards.

Loading the lessons:

- **Cursor and Codex cannot include a file,** so they get a copy (`docs/research/tool-loading.md`
  Q6, Q8; ADR 0007). Codex stops adding AGENTS.md files at 32 KiB in all
  (`project_doc_max_bytes`, Q8). 40 lessons fit easily, but a long AGENTS.md plus the
  block can cross the limit; the docs do not say whether Codex then cuts the file or
  leaves it out. The lesson check does not measure the size, so it stays green.
- **Claude Code reads AGENTS.md only when there is no CLAUDE.md** (Q2), so it needs the
  import. With the "Project instructions" setting at `claude-md-and-agents-md`, or a
  CLAUDE.md that imports AGENTS.md as well as the register, the lessons load twice.
- **An AGENTS.md that is a link** (to CLAUDE.md, say) gets the block written through
  the link when the target is inside the repo; sync refuses a link that leads outside.
  If that CLAUDE.md also imports the register, Claude Code loads the lessons twice.
- **An import inside a code block or a code span is not loaded** (Q1): the import line
  must stand on its own line, as in the template.

GitHub layer (`docs/github-setup.md`):

- **Some agents skip the kit's hooks,** so CI and CODEOWNERS are all that cover them:
  Claude Code on the web in a project or with several repositories, and Cursor and
  Codex (the kit ships no hook for them). For the Claude Code GitHub Action and the
  Copilot coding agent, the docs do not say whether repo hooks run. CI covers an agent's work only when it
  reaches the repository as a pull request; a commit made with the Action's default
  `GITHUB_TOKEN` starts no workflow (`docs/research/cloud-agents.md`).
- **CODEOWNERS matches case exactly** (`docs/research/github-codeowners-protection.md`,
  section 6). The guard folds case on Windows and macOS, so a `Claude.md` is guarded
  in the session but has no code owner. CI's `check-instructions` judges case as the
  runner's disk does: on `ubuntu-latest`, `Claude.md` is not a protected file.
- **check-instructions catches what Unicode marks invisible**
  (`Default_Ignorable_Code_Point`), not look-alikes: a Cyrillic `а` for a Latin `a`
  passes, and so does U+2028. It fails on legitimate uses outside an emoji: U+200C in
  Persian or Indic text, a soft hyphen, U+034F in Hebrew.
- **The check reads every protected file as UTF-8** (BUG-104, BUG-108, BUG-109). A
  file that is not valid UTF-8 or holds a NUL byte fails, and so does one with a
  `.gitattributes` `working-tree-encoding`, at its own path or, through a symlinked
  folder, at its target's path, since git may then check out other bytes than it
  stores. A file saved in another encoding whose bytes are also valid UTF-8 with no
  NUL (UTF-16 of text with no ASCII in it, UTF-7) is judged as that UTF-8: a tool that
  reads it in its own encoding could see a character the check did not. A binary file
  in a protected folder, such as an image or a font under `.claude/skills/<name>/`,
  fails: keep it outside the folders agents load. A control character other than tab,
  line feed and carriage return fails too, a form feed included.
- **check-instructions sees only files git lists** (red-team F3, F5, F8,
  `evals/proposed/2026-12-03-ci.md`). An ignored `CLAUDE.local.md` or
  `.claude/settings.local.json` is never checked, though the guard asks before an
  edit to either; nor is a file listed in `.git/info/exclude`, a file in a submodule
  or nested repository, or a file a CLAUDE.md imports with `@path` that the guard
  does not protect.
- **A symlinked folder is guarded only through the link.** The check follows a tracked
  link such as `.claude/skills -> ../docs/x`, but the guard judges an edit at the path
  it is given: an edit to `docs/x/deploy/SKILL.md` is allowed without a prompt, though
  agents load it as a skill (red-team F4).
- **A pull request may change the workflow it is checked by.** A `pull_request` run
  uses the pull request's merge commit (`docs/research/github-actions-refs.md`,
  section 3), so an edit to `verify.yml` may drop a check in that same run; this has
  not been tried. The guard asks before that edit in the session, and CODEOWNERS
  names the owner, but only required code-owner review stops it at merge (red-team Q4).
- **A solo maintainer cannot require code owner review** without blocking their own
  pull requests (`docs/github-setup.md`, section 4); until there is a second reviewer,
  CODEOWNERS only names who owns what.

### What "ask" does in each permission mode

The guard answers "ask" for most instruction files, and the template adds `ask` rules
for the fixed names (ADR 0005). What a person sees depends on the mode. Sources:
`docs/research/claude-code-hooks.md` §5, §8 and `docs/research/claude-code-precedence.md` §5.

| Mode | The hook's "ask" | An explicit `ask` rule |
| --- | --- | --- |
| default | Not documented per mode. The docs say "ask" "prompts the user to confirm." | Prompts. |
| acceptEdits | Not documented. | Prompts ("Actions no mode auto-approves"). |
| plan | Not documented. | Prompts ("Actions no mode auto-approves"). |
| auto | Goes to the permission prompt; the classifier does not decide it. | Prompts. |
| dontAsk | Not documented. The docs say anything that would prompt is denied. | Denied. |
| bypassPermissions | Not documented. | Prompts ("Explicit ask rules ... still prompt"). |
| `claude -p` | Not named. Calls that need approval are denied unless an allow rule, a hook, a `canUseTool` callback or `--permission-prompt-tool` approves them. | Denied, unless `--permission-prompt-tool` answers. |

## Not yet verified

Whether lessons help:

- **Each setup ran once.** The Grok bake-offs gave one task to several agent setups,
  side by side. The five seed lessons (`kit/test/fixtures/seed-lessons-original.md`)
  cite the sweep and a pilot run. Each setup
  ran one time. grok-bakeoff-arena has one `run/<setup>-1` branch for each of its four
  setups, and grok-bakeoff-sweep has one for each of its three. Branch lists, read
  2026-12-03: https://github.com/ryanjmichie-git/grok-bakeoff-arena/branches,
  https://github.com/ryanjmichie-git/grok-bakeoff-sweep/branches. One run shows what
  can go wrong, not how often. This will be revised after testing on more
  repositories.
- **The register has no run data yet.** No run has compared an agent that loads the
  register with one that does not.
- **The paired replay has not been run.** The proposed test rebuilds about 10 tasks
  from the seed lessons, plus 5 controls. It runs each with and without the register:
  about 90 runs, estimated at $290 (`hillclimb/program.md`, "Hill C"). It is a later
  project (`specs/00-product.md`, "Non-goals").

The kit:

- **Base refs in CI.** The GitHub docs do not say whether `origin/<base>` exists
  after `actions/checkout` with `fetch-depth: 0` on a pull request. Nor do they say
  whether HEAD is detached on a push (`docs/research/github-actions-refs.md`, sections
  4 and 5).
  This repository's runs show it works. On pull request #9 (run 47136506495), the
  check found the base and named the branch. Push runs on `main` pass (run
  47128233440). That rests on these runs, not on a documented promise.
- **macOS.** A CI leg runs on `macos-latest` since sprint 6 (run 47124788389: 258
  tests pass, the 9 Windows-only tests skip), including the three that need a disk
  that ignores case. The guard's Unicode-form rule is tested only through `decide`,
  with paths written by hand. No one has used the kit on a Mac.
- **The "Not documented" rows above.** A person checks them once in a real session
  (a temp folder, the template, one CLAUDE.md edit in default, acceptEdits and
  bypassPermissions) and records the result in HANDOFF.md.
- **The template's rule paths.** That `Edit(/**/CLAUDE.md)` matches a CLAUDE.md at the
  project root as well as in subfolders follows from gitignore syntax; it has not been
  seen in a live session.
- **The Stop gate's messages.** The docs say `systemMessage` is shown to the user, but
  the Stop section does not say so for Stop in particular
  (`docs/research/claude-code-stop-hook.md` §2). A person checks once that the "repo
  is red" message shows in a real session. The gate's timeout test runs on Windows,
  Linux and macOS (CI).
- **Cursor's side of the loading.** Every Cursor fact comes from docs.grok.com
  (Cursor's desktop app is now called Grok Build), read through a tool that returns
  processed text (`docs/research/tool-loading.md`, GROK-HOST). That Cursor loads the
  AGENTS.md block and the skill from `.claude/skills/` has not been seen in a live
  session; nor has Codex loading the block.
- **The propose-lesson skill in a live session** (AC-05.5): the README's manual check.
- **The user-level install in a live session** (AC-04.3): the README's manual check.
  The tests run the written entry's command with no shell, as Claude Code's exec form
  does, but not inside Claude Code.
