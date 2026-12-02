# Claude Code: Stop hook, and Node child_process on Windows

Read on 2026-12-02. Sources: code.claude.com/docs/en/hooks (all but the last 1,514 of about 301,514
characters, read in chunks), hooks-guide, nodejs.org/api/child_process.html (0 to 123,596 of 123,596 in two reads;
the EINVAL item comes from a Node.js security blog, see Q8). Pages came through a page-fetch tool that returns
processed text, so quotes are as returned. Facts only.
Changed since: nothing in `claude-code-hooks.md` or `claude-code-precedence.md` differs on the Stop pages.
The `onFailure`, 600 s default timeout and de-duplication facts are re-confirmed. `claude-code-hooks.md` did
not record the Stop block cap or `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`; that is new here.

## 1. Stop input on stdin

- Common fields: `session_id`, `prompt_id`, `transcript_path`, `cwd`, `scratchpad_dir`, `permission_mode`, `effort`, `hook_event_name`
  (`permission_mode`: "Not all events receive this field").
- Stop adds `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons`.
  > "Stop hooks receive `stop_hook_active`, `last_assistant_message`, `background_tasks`, and `session_crons`."
- `stop_hook_active`:
  > "`true` when Claude Code is already continuing as a result of a stop hook."
  The docs say to check it "to avoid blocking on a condition that will never resolve". When it is false: first Stop of a turn.
- `last_assistant_message`: the text of Claude's final response. The docs prefer it over reading `transcript_path`:
  > "the transcript file isn't guaranteed to include the final message at Stop time on all versions."
- `background_tasks` and `session_crons`: arrays, "present when the task registry is reachable", empty when nothing is in flight.
- URL: https://code.claude.com/docs/en/hooks

## 2. Stop output

- `{"decision":"block","reason":"..."}`: prevents Claude from stopping; Claude reads `reason`; the turn continues.
  > "`reason`: Required when `decision` is `"block"`. Tells Claude why it should continue."
  Omit `decision` to allow the stop.
- Exit 2 on Stop (table row): "Prevents Claude from stopping, continues the conversation."
  > "A hook that blocks by exiting 2 routes the same way as `reason`: Claude receives the stderr message"
  So stderr on exit 2 goes to Claude as the reason.
- Exit 2 with JSON that sets no block: for Stop and SubagentStop the JSON "takes precedence over exit code 2" and the turn ends; to keep Claude working, leave the field out. (Wording as returned; the sentence was a paraphrase by the fetch tool, quote not verified verbatim.)
- Missing-script guard on Stop: if stdout is blank and stderr contains `No such file` or `can't open`, exit 2 is "a non-blocking error".
- `continue: false`:
  > "If `false`, Claude stops processing entirely after the hook runs."
  `stopReason`: "Message shown to the user when `continue` is `false`. It stays in the conversation, so Claude sees it if the conversation continues." Whether `continue: false` overrides a Stop `decision: "block"` in the same output: Not found.
- `systemMessage`:
  > "Warning message shown to the user."
  Audience is the user; the docs do not say Claude sees it. In Agent SDK and `stream-json` output it can arrive as an `SDKInformationalMessage`. The page says "Some events discard it or deliver it elsewhere, and each event's section says so"; the Stop section has no statement on it. Whether it is shown on Stop specifically: Not found. The troubleshooting list says a success is silent "unless the hook's JSON surfaces something, such as `systemMessage` or Stop hook feedback."
- `decision: "block"` and `systemMessage` in one output on Stop: Not found. Stop decision table lists `decision`, `reason`, `hookSpecificOutput.additionalContext`; `systemMessage` is a general JSON-output field.
- `additionalContext` (Stop): feedback for Claude; "unlike `decision: "block"` it is shown in the transcript as hook feedback rather than a hook error." The conversation continues.
- JSON is read on exit 0 (the intended code for JSON) and on exit 2.
- URL: https://code.claude.com/docs/en/hooks

## 3. Cap on consecutive blocks

- Documented: 8, overridable.
  > "after stop hooks have continued the turn eight times in a row, Claude Code overrides the next block and ends the turn."
  The count resets each time Claude calls a tool. Raise it with env var `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`. `additionalContext` goes through the same cap.
- Hooks-guide: "Claude keeps working instead of stopping, then ends the turn with a warning that the Stop hook blocked too many consecutive times." Trigger: "eight times in a row with no tool call from Claude in between."
- The dev script comment ("caps stop-hook continuations at 8") matches, except that the cap is the default, resets on any tool call, and can be changed by env var.
- URLs: https://code.claude.com/docs/en/hooks ; https://code.claude.com/docs/en/hooks-guide

## 4. When Stop fires; matcher

- Fires:
  > "Runs when the main Claude Code agent has finished responding."
  Also: "`Stop` hooks fire whenever Claude finishes responding, not only at task completion."
- User interrupt: does not fire.
  > "Does not run if the stoppage occurred due to a user interrupt."
  Esc versus Ctrl-C are not distinguished: Not found.
- API error: Stop does not run; `StopFailure` runs instead.
  > "Runs instead of Stop when the turn ends due to an API error."
  StopFailure has no decision control; its output and exit code are ignored apart from `terminalSequence`.
- `claude -p`: Not found for Stop. Other text implies hooks run under `-p` (a skill-frontmatter hook "can run under `-p`"), but no sentence states it for Stop. `terminalSequence` is ignored in `-p`.
- Subagents: `SubagentStop` is a separate event: "Runs when a Claude Code subagent has finished responding." It takes a matcher on agent type, and its input adds `agent_id`, `agent_type`, `agent_transcript_path`, `last_assistant_message`, `stop_hook_active`; `transcript_path` stays the main session's. Stop is described as main-agent only; no sentence says outright that Stop never fires for a subagent. SubagentStop also fires for internal agents (prompt suggestions, `/btw`).
- Matcher on Stop: not supported, silently ignored.
  > "`Stop` ... | no matcher support | always fires on every occurrence"
  > "If you add a `matcher` field to an event without matcher support, it is silently ignored."
- URL: https://code.claude.com/docs/en/hooks

## 5. Timeout, crash, other exit codes, `onFailure`

- Exit codes: exit 0 success; exit 2 blocks (Stop: continues the conversation). Any other code:
  > "Non-blocking error: your hook exits with any other code, or fails in some other way... The action goes ahead."
  On Stop that means the turn ends.
- Timeout: default 600 s for `command`.
  > "Claude Code cancels a `command`... hook that reaches its `timeout`, discarding the hook's output, so on most events a timed-out hook renders no decision."
  So output printed before the cancel is dropped. Whether the turn then ends on Stop: not stated for Stop; "no decision" implies it ends.
- Whether Claude Code kills a timed-out hook's child processes: Not found.
- `onFailure: "block"` on Stop: no effect.
  > "The field has no effect on these hooks: `Stop`, `SubagentStop`, `TaskCompleted`, and `TeammateIdle`"
  Reason given: exit 2 on these events "sends Claude back to keep working, and Claude can't repair a hook that won't run."
- Hook crash or missing script on Stop: exit 2 with `No such file` stderr is non-blocking (Q2); other failures are non-blocking.
- URL: https://code.claude.com/docs/en/hooks

## 6. Same hook at user and project level

- Both are read; entries merge (`claude-code-precedence.md` §"Levels merge").
- Identical handlers run once:
  > "If you define the same handler in more than one settings file, it runs once."
  What "same" means (command string, `args`, `type`, `timeout`): Not found. A plugin's or skill's copy "stays separate".
- Several matching hooks run in parallel, not in order:
  > "When an event fires, its matching hooks run in parallel."
  The sentence continues with a limit of 12 concurrent prompt or agent hooks. Ordering among command hooks: none stated.
- Two different Stop commands (for example, a user-level and a project-level path to different scripts) are two handlers and both run at once.
- URL: https://code.claude.com/docs/en/hooks

## 7. `CLAUDE_PROJECT_DIR` and working directory

- `CLAUDE_PROJECT_DIR`: "the project root where the session started". Both command forms export it on the spawned process. The page's own example uses it in a Stop hook. Whether it is set for Stop specifically beyond that example: no Stop-only statement.
- Working directory:
  > "Handlers run in the current directory with Claude Code's environment."
  If that directory is gone, the fallback order is: the session start directory, the project root, the home directory, the system temp directory. So the working directory is the current directory, not documented as the project root.
- The stdin `cwd` field is "Current working directory when the hook is invoked". It is the worktree root after Claude enters a worktree, and the new directory after Claude runs `cd`. So `cwd` can differ from `CLAUDE_PROJECT_DIR`.
- URL: https://code.claude.com/docs/en/hooks

## 8. Node.js child_process (Windows)

- `spawnSync(cmd, { shell: true })`:
  > "Uses `'/bin/sh'` on Unix, and `process.env.ComSpec` on Windows."
  Fallback: "`'cmd.exe'` is used as a fallback if `process.env.ComSpec` is unavailable." For cmd the docs say it "should understand the `/d /s /c` switches". `windowsVerbatimArguments` is set to true automatically when the shell is cmd.
- `spawnSync("npm", [...])` without a shell: the child_process page text read does not mention EINVAL. It says:
  > "`.bat` and `.cmd` files are not executable on their own without a terminal, and therefore cannot be launched using `child_process.execFile()`."
  It lists spawning with `shell`, `exec()`, or `cmd.exe /c` as the ways. Secondary (official Node security blog, via search summary only, page not opened): since the April 2024 releases (CVE-2024-27980, bypass CVE-2024-36138 in July 2024), spawn and spawnSync of `.bat`/`.cmd` without `shell` throw EINVAL. Whether `npm` resolves to `npm.cmd` here: the docs read do not say.
  URLs: https://nodejs.org/api/child_process.html ; https://nodejs.org/en/blog/vulnerability/april-2024-security-releases-2
- `timeout`: "In milliseconds the maximum amount of time the process is allowed to run." `killSignal` default `'SIGTERM'`.
  > "When a timeout has been encountered and `killSignal` is sent, the method won't return until the process has completely exited."
  The result's `error` is "The error object if the child process failed or timed out." Value of `status` on timeout: Not found in the text read. On Windows, signals are coerced: `subprocess.kill()` with a known signal name "does the same" as `SIGKILL`.
- Grandchildren: no statement for Windows or for `timeout`. For Linux:
  > "On Linux, child processes of child processes will not be terminated when attempting to kill their parent."
  With `shell: true` on Windows the direct child is `cmd.exe`; whether `node --test` under `npm run verify` is killed: Not found.
- `spawnSync` returns `r.error` set when the child "failed or timed out"; the dev script reads `r.error.message` for that case.

## Contradictions and notes against the spec and dev script

- Dev script comment "caps stop-hook continuations at 8": correct as a default; it resets on any tool call and `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` changes it.
- R3.4 / dev script: `stop_hook_active` is true on any continuation caused by a stop hook; the dev script only logs it. The docs' stated use is to avoid blocking on a condition that never resolves.
- R3.4 `systemMessage` on allow: docs define it as a user-facing warning; Claude is not said to see it. With `decision: "block"` in the same JSON: Not found.
- R3.1 / R3.5 timeout: command hook default timeout is 600 s; a timed-out hook's output is discarded and gives no decision. A `verifyTimeoutSeconds` above the hook's own `timeout` would cancel the hook first.
- R3.5: `npm` through `shell: true` runs under cmd.exe on Windows (`ComSpec`). Without a shell, `.cmd` spawn is a documented EINVAL risk (secondary source).
- R3.6: exec form needs a real executable on Windows (`claude-code-hooks.md` §7); `node` with `args` fits. Stop takes no `matcher`.
- AC-03.2: two different commands both run, in parallel; "same handler" is not defined, so de-duplication across user and project levels is not guaranteed for scripts at different paths.
