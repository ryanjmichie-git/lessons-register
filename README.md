# lessons-register

Coding agents load instruction files (CLAUDE.md, AGENTS.md, skills, settings) at the
start of every session, and they can also edit them. This kit asks a person before
Claude Code's edit tools change those files, and gives a team a lessons register that
agents can only propose to.

It works in Claude Code first, on Windows first, in a repository or in a folder with
no git. It needs Node 24 and git, and installs no packages.

## How it protects

A rule written inside CLAUDE.md is text the agent reads. The agent can ignore it, and
one edit can delete it. So **every guard lives outside the file it protects**, in
three layers:

| Layer | When it runs | What it does |
| --- | --- | --- |
| 1. Guard hook | Before each file edit in Claude Code | Asks a person before an edit to an instruction file lands. Denies an edit to the register on any branch but `lesson/*`. |
| 2. Stop gate | When Claude Code ends a turn | Runs your verify command, the lesson check included. While it fails, Claude keeps working, up to 3 identical failures in a row or 8 blocks in one turn ([docs/stop-gate.md](docs/stop-gate.md)). |
| 3. CI and CODEOWNERS | On each pull request (CI: when it starts a workflow) | Runs the lesson check and a hidden-character check on Windows, Linux and macOS. Asks a named person to review changes to instruction files. |

Under all three sits recovery: git in a repository, or a local file-history tool in a
folder without git. The kit does not do recovery.

For which layer covers which tool, and when to use a hook, a permission rule or an
instruction, read [docs/GUARDING-INSTRUCTION-FILES.md](docs/GUARDING-INSTRUCTION-FILES.md).

## Get the kit

```
git clone https://github.com/ryanjmichie-git/lessons-register
```

Both setups copy or run files from this clone. The paths below start at its top
folder.

## Set up a repository

About five minutes. It needs Claude Code 2.1.295 or later: the settings use
`"onFailure": "block"`, which older versions do not document
([docs/research/claude-code-hooks.md](docs/research/claude-code-hooks.md), section 4).

1. In your repository, start a branch. The register may change only on a `lesson/*`
   branch, so the setup goes on one:

   ```
   git switch -c lesson/setup
   ```

2. Copy these files from the kit into your repository, in File Explorer or any shell:

   | From the kit | To your repository |
   | --- | --- |
   | `kit/bin/guard-instructions.mjs`, `stop-verify.mjs`, `check-lessons.mjs`, `check-instructions.mjs`, `sync-lessons.mjs` | `.claude/hooks/` |
   | `kit/templates/claude/settings.json` | `.claude/settings.json` |
   | `kit/templates/claude/skills/propose-lesson/` | `.claude/skills/` |
   | `kit/templates/lessons/team-lessons.md` | `lessons/team-lessons.md` |
   | `kit/templates/lessons/claude-md-import.md` | Append to `CLAUDE.md` |

   If `.claude/settings.json` exists, merge the template's `permissions` and `hooks`
   into it. If your CLAUDE.md is at `.claude/CLAUDE.md`, the import line is
   `@../lessons/team-lessons.md` ([kit/README.md](kit/README.md)).

3. Add the two kit checks to the `verify` script in `package.json`:

   ```json
   {
     "scripts": {
       "verify": "node .claude/hooks/check-lessons.mjs && node .claude/hooks/check-instructions.mjs"
     }
   }
   ```

   Add your own checks after another `&&`, such as `&& npm test`. With no
   `package.json`, set `verify` in `.lessons-register.json`
   ([docs/stop-gate.md](docs/stop-gate.md)).

4. If your repository has an `AGENTS.md` at its top folder, copy the register into it.
   Cursor and Codex read AGENTS.md, and their docs show no import that would pull the
   register in ([docs/research/tool-loading.md](docs/research/tool-loading.md), Q6 and
   Q8):

   ```
   node .claude/hooks/sync-lessons.mjs
   ```

5. Run the checks. Each kit check prints `ok`:

   ```
   npm run verify
   ```

   With no `package.json`, run the two checks instead:

   ```
   node .claude/hooks/check-lessons.mjs
   node .claude/hooks/check-instructions.mjs
   ```

6. Commit on `lesson/setup`, open a pull request, and merge it when a person
   approves. From then on, Claude Code in this repository asks before it edits an
   instruction file, and runs verify before it ends a turn.

7. For CI, CODEOWNERS and a required check on `main`, follow
   [docs/github-setup.md](docs/github-setup.md).

## Set up your user profile

This puts the guard in front of instruction files in every folder: your own
`%USERPROFILE%\.claude`, workspace folders without git, and every repository. It
installs the guard only, not the Stop gate or a register. It needs Claude Code 2.1.295
or later. From the folder that holds the clone, in PowerShell, cmd or Git Bash, or on
macOS and Linux:

```
node lessons-register/kit/bin/install-guard.mjs
node lessons-register/kit/bin/install-guard.mjs --apply
```

The first run is a dry run: it shows what would change and writes nothing. `--apply`
copies the guard to `%USERPROFILE%\.claude\hooks\lessons-register\` (`~/.claude/...`
on macOS and Linux, or under `CLAUDE_CONFIG_DIR` if you set it:
[docs/research/claude-code-hooks.md](docs/research/claude-code-hooks.md), section 10). It backs up
`settings.json` beside it with a timestamp, and adds one PreToolUse entry. The clone
can move or go afterwards. Run `--apply` again after you update the kit. `--remove`
takes the entry and the copy out, and keeps the backups.

## How a lesson gets in

1. Something goes wrong. Someone tells Claude Code "make that a team lesson".
2. The propose-lesson skill drafts one line with a source a teammate can open: a URL,
   a commit hash or a `path:line`. It shows the line and waits for a yes.
3. It creates a `lesson/<slug>` branch, adds the line, runs verify and commits. It
   asks before any push or pull request.
4. A person reviews the pull request and merges it. Every teammate gets the lesson on
   their next pull.

Any other route fails. The guard denies an agent's edit to the register on any other
branch. At the Stop gate and in CI, the lesson check fails when:

- the register changes off a `lesson/*` branch;
- a lesson has no source;
- the register holds more than 40 lessons.

## Limits

- **The guard sees the file-edit tools, not shell commands.** `echo >> CLAUDE.md` goes
  past it. In a repository, the lesson check and CI still catch shell writes to the
  register.
- **"Ask" means a person decides.** A person who answers yes lets the edit through. In
  `dontAsk` mode, and in `claude -p` with nothing to approve it, an edit that would
  prompt is denied ([docs/research/claude-code-hooks.md](docs/research/claude-code-hooks.md),
  section 5).
- **The guard runs in Claude Code only.** Cursor does not enforce a hook's "ask", and
  Codex lets the edit go ahead, so the kit wires no hook there
  ([docs/research/cursor-codex-hooks.md](docs/research/cursor-codex-hooks.md)). For
  them, and for agents that run in the cloud, CI and CODEOWNERS may be the only layer
  ([docs/research/cloud-agents.md](docs/research/cloud-agents.md)).
- **The hidden-character check catches invisible characters, not look-alikes.** A
  Cyrillic `а` in place of a Latin `a` passes.
- **There is no proof yet that lessons help.** The register has no run data, and the
  test that would measure it has not been run.

The full list, with sources: [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Evidence

The kit grows out of the lessons register in
[cursor-agent-swarm](https://github.com/ryanjmichie-git/cursor-agent-swarm), the
original demo. A later review found two gaps in its lesson check. On this repository's
lessons suite, that check scores 12/17, with five critical misses. The kit's check
scores 17/17 on the dev cases, used while building, and 7/7 on the holdout cases,
which the builder is not allowed to read. The guard scores 68/68 and 17/17 ([evals/README.md](evals/README.md),
[docs/hillclimb-log.md](docs/hillclimb-log.md),
[harness/sprint-06-eval.md](harness/sprint-06-eval.md)).

## Manual checks

A person runs each once on a real machine and records the date in `HANDOFF.md`.

- **The clone from GitHub.** On a machine with no GitHub sign-in, run
  `git clone https://github.com/ryanjmichie-git/lessons-register`. Expect a
  `lessons-register` folder. While this repository is private, the clone fails for
  anyone without access.

- **The user-level install (AC-04.3).** After `--apply`, make an empty folder outside
  any git repo, start Claude Code in it, and ask it to create a CLAUDE.md there. Expect
  a permission prompt whose reason says the file is one "coding agents load as
  instructions or settings". Answer no; the file must not exist afterwards.

- **The propose-lesson skill (AC-05.5).** Use a repo with the skill at
  `.claude/skills/propose-lesson/` and a clean working tree. Start a fresh Claude Code
  session and say "make that a team lesson: <a rule>, source <a URL>". Expect the
  skill to show the line and wait for a yes. Then it creates `lesson/<slug>` from the
  base branch, adds the line, runs verify and commits. It asks before any push or pull
  request, and switches back to the branch you started on.

## How this was built

Spec, contract, build, independent evaluation, hill-climb: one sprint per spec, in
Claude Code.

| Where | What |
| --- | --- |
| [specs/](specs/) | The contract: the product, one spec per component, the success criteria. |
| [evals/](evals/) | 85 guard cases and 24 lesson-check cases, graded by code. The builder is not allowed to read the holdout cases. |
| [harness/](harness/) | Each sprint's contract and the evaluator's report, written in a fresh context. |
| [docs/hillclimb-log.md](docs/hillclimb-log.md) | Every climb on an eval suite, kept or reverted. |
| [docs/decisions/](docs/decisions/) | The design decisions (ADRs). |

`npm run verify` runs the whole gate: the harness lint, every test, and the eval
suites.
