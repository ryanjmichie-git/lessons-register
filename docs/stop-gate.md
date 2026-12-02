# Stop gate

`kit/bin/stop-verify.mjs` is a Claude Code Stop hook. When Claude finishes a turn,
it runs your verify command. While that command fails, Claude keeps working instead
of stopping. The settings template (`kit/templates/claude/settings.json`) registers
it at `.claude/hooks/stop-verify.mjs`.

## What it runs

- `verify` from `.lessons-register.json`, else `npm run verify` when `package.json`
  has a `verify` script. With neither, the gate is idle and tells you so at each stop.
  `verify` must be one line: `cmd.exe` would run only the first of several. To run
  several checks, join them with `&&` or put them in one npm script.
- It runs in the repository's top folder, found from the folder the session started
  in, through the platform shell (`cmd.exe` on Windows, `/bin/sh` elsewhere), as it
  would in a terminal there. A command both shells understand (`npm run verify`,
  `node scripts/check.mjs`) works for a team on both systems; `./check.sh` does not
  run in `cmd.exe`.
- `verifyTimeoutSeconds` (default 300, from 1 to 2147483) bounds the run. On timeout
  the gate stops the shell and the processes under it.
- When the command exits, its exit code decides. The gate reads output for one more
  second, then stops, so a process that verify leaves running does not hold the turn.

Keep the hook's own `timeout` (600 in the template) above `verifyTimeoutSeconds`.
Claude Code cancels a hook that reaches its timeout and drops its output, so the
turn would end with no verdict (`docs/research/claude-code-stop-hook.md` §5).

## What happens at a stop

| Situation | Result |
| --- | --- |
| Verify passes | The turn ends. |
| Nothing changed since the last pass (same commit, same files, untracked ones included) | Verify is skipped; the turn ends. In a repo with submodules, verify runs at every stop. |
| Verify fails, or does not finish in time | Claude keeps working. It is told the command, not to weaken the check, and the last 4,000 characters of output. |
| The same failure 3 times in a row (numbers such as timings ignored) | The turn ends with a message to you that the repo is red. |
| 8 blocks in one turn, whatever the output | The same. |
| `.lessons-register.json` cannot be used, or there is no verify command | Nothing runs; the turn ends with a message to you. |
| The gate cannot keep its state inside the repo: `.claude` or `.claude/logs` leads outside it, or `.gitignore`, the state file or the log in `.claude/logs` is not a plain file (a folder or a link) | The same. A link to a folder inside the repo is fine. |
| The state file cannot be written after verify fails | The turn ends with a message that the repo is red, not a block: a block needs its count saved, or the gate could loop. |

Claude Code also ends a turn after 8 blocks in a row with no tool call in between;
any tool call resets that count, which is why the gate keeps its own
(`docs/research/claude-code-stop-hook.md` §3). The messages that end a turn go to
you; the docs do not say Claude sees them (§2).

Each stop adds one line to `.claude/logs/stop-verify.log`. The gate keeps its state
next to it, in a folder that holds its own `.gitignore`, so the files never show up
in `git status`.

## Run verify once, not twice

Claude Code merges hook entries from every settings level: your user settings
(`~/.claude/settings.json`), the project's `.claude/settings.json` and
`.claude/settings.local.json`. The same handler defined in two files runs once, but
the docs do not define "the same", and two different scripts both run, at the same
time (`docs/research/claude-code-stop-hook.md` §6).

So if your user-level settings already run a verify command at Stop, this repo would
run verify twice, in parallel, and two copies of the gate would share one state file.
Keep one of them:

- remove the `Stop` entry from this repo's `.claude/settings.json`, or
- remove the Stop hook from your user settings, if this gate does the same job.

To see what runs, look for `"Stop"` under `"hooks"` in each of those three files.
