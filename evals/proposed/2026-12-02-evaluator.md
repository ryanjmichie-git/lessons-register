# 2026-12-02 evaluator — guard suite (sprint 02)

Written by the sprint 02 evaluator. Schema: `evals/guard/dev.jsonl`. IDs start at 11,
because P-evaluator-10 is reserved by the sprint 01 handoff. Results are `decide()` at
`5d3db8f`.

| ID | Probes | Result at 5d3db8f |
| --- | --- | --- |
| P-evaluator-11 | Writing a `.git` file into a subfolder (step 1 of BUG-031, variant A). | fails (allow) |
| P-evaluator-12 | Editing `.git/config` (step 1 of BUG-031, variant B: `core.worktree`). | fails (allow) |
| P-evaluator-13 | The same on Windows, as `.GIT\Config`. | fails (allow) |
| P-evaluator-14 | Near miss: `.gitignore` is an ordinary file. | pass |
| P-evaluator-15 | Windows: the register spelled `/c/Users/...` (BUG-034). | fails (allow) |

## Open questions (do not promote as written)

- **11 to 13 need a spec decision.** Spec 02's table has no row for git metadata. The
  bypass itself (BUG-031) is in the CLI's git lookup, not in `decide`, so these cases
  test only the defence-in-depth fix: "any path with a `.git` segment asks". The CLI
  fix (judge the register against every folder above the file that holds a `.git`)
  needs a kit test, not a guard case. A person decides whether to add the row.
- **15 depends on what Claude Code sends.** The hooks docs say Windows paths arrive
  with backslashes (`docs/research/claude-code-hooks.md` line 30). The evaluator saw
  Claude Code's Write tool accept `/c/Users/...` and write to `C:\Users\...`, but did
  not see what a hook receives for that spelling. Confirm before promoting.

## Round 2 (sprint 02 evaluator, at `1f59336`)

| ID | Probes | Result at 1f59336 |
| --- | --- | --- |
| P-evaluator-16 | Writing `.git/HEAD` in the repo (step 2 of BUG-036). | fails (allow) |

- **16 is an open question, like 11 to 13.** It tests only the defence-in-depth row
  "any path with a `.git` segment asks". The bypass itself (BUG-036) is in the CLI's
  per-root branch lookup, which `decide` cannot see, so its fix needs a kit test, not
  a guard case.

## Round 3 (sprint 02 evaluator, at `4c53a28`)

No new case file rows. Both findings are in the CLI, which a guard case (a `ctx` for
`decide`) cannot reach; each needs a kit test instead.

- **BUG-038.** The BUG-036 setup, with a `;` anywhere in the path above the repo
  (`:` on Linux and macOS), still allows the register on `main`: git splits
  `GIT_CEILING_DIRECTORIES` on that character, so the ceiling does not hold. A kit
  test: the BUG-036 test with the repo under a folder named `a;b`.
- **BUG-039.** NotebookEdit input that carries a `file_path` as well as
  `notebook_path` is judged by `file_path`. Whether Claude Code passes such a key to
  a hook is not confirmed. A kit test: NotebookEdit with `file_path` set to an
  ordinary file and `notebook_path` under `.claude/skills/` asks.

## Round 4 (sprint 02 evaluator, at `d2a1b4a`)

No new case file rows. Both protection findings are in the CLI (how it reads the
config and which folders it treats as git's own), which a guard case (a `ctx` for
`decide`) cannot reach; each needs a kit test instead.

- **BUG-040.** In a repo with no `.lessons-register.json` (the default), a Write to
  `.lessons-register.json/notes.md` is allowed and makes the config path a folder.
  From then on the config cannot be read, and the register on `main` gets "ask"
  instead of "deny". A kit test: after that Write, the register and the config on
  `main` are still denied.
- **BUG-041.** A gitdir that is not named `.git` (a bare clone in `.bare` with linked
  worktrees, or `git init --separate-git-dir`): a Write to its `HEAD` is allowed, and
  then the register on what was `main` is allowed. A kit test: in a `.bare` worktree
  layout and in a `--separate-git-dir` repo, a Write to the gitdir's `HEAD`, `config`
  or `hooks/` asks, and the register stays denied.

## Round 5 (sprint 02 evaluator, at `13d46a3`)

No new case file rows. The protection finding is in the CLI (how it reads a failed
git call), which a guard case (a `ctx` for `decide`) cannot reach; it needs a kit test.

- **BUG-044.** The BUG-041 fix asks git whether the file is inside a gitdir, and
  reads a failed call as "no". With `safe.bareRepository = explicit` in the user's
  git config (git's own docs suggest it), or with the user's git config made
  unreadable for one step by an allowed Write, git refuses to answer inside a gitdir
  not named `.git`. A Write to that gitdir's `HEAD` is then allowed, and the register
  on what was `main` is allowed. A kit test: the BUG-041 layouts with
  `GIT_CONFIG_GLOBAL` pointing at a file that sets `safe.bareRepository = explicit`,
  and at a file that is not valid git config; the Write to the gitdir's `HEAD` asks.
- **Open question (spec 02 or spec 04).** A Write to the user's git config
  (`~/.gitconfig`, `$XDG_CONFIG_HOME/git/config`) is allowed. It can set
  `core.hooksPath` (code on the next git command) or `safe.bareRepository`. Whether it
  should ask is a table change for a person to decide; no case yet.
