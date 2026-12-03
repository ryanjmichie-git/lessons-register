# Cloud agents: do they run project hooks? (spec 06 R6.5)

Read: 2026-12-03. Official sources only unless labelled. Facts only.

## 1a. Claude Code on the web (cloud sessions)

- Repo `.claude/settings.json` hooks and permission rules: loaded in a session with one repository, because
  the file is part of the clone. Table row: "Your repo's `.claude/settings.json` hooks and permission rules | Yes, in a session with one repository".
- Exceptions: a cloud thread inside a "project" loads none of them. Quote (settings page):
  > "none of a repository's `.claude/settings.json` permission rules, hooks, or `env` apply"
  A session with several repositories (Anthropic-hosted) reads only `enabledPlugins` and `extraKnownMarketplaces`
  from each repo's settings, "not permission rules, hooks, `env`, or other keys".
- Which hook events: the pages name SessionStart hooks (run "the same in the cloud as locally", with caveats);
  they do not list PreToolUse or Stop separately. PreToolUse/Stop in the cloud: Not found by name.
- User `~/.claude/settings.json`: not read. Quote: "If you have SessionStart hooks in your user-level `~/.claude/settings.json`, don't expect them in the cloud."
  `~/.claude/CLAUDE.md`, user skills, agents, commands: No. `.claude/settings.local.json`: not read.
- Managed settings: only server-managed settings reach a cloud session (not Claude Tag sessions); a device `managed-settings.json` does not.
- Setup script: configured in the environment dialog at claude.ai/code, not in the repo; cached only if it finishes in about 5 minutes.
  It can write `~/.claude/CLAUDE.md`. SessionStart hook default timeout 600 s. Env var `CLAUDE_CODE_REMOTE=true` marks cloud runs.
- Delivery: Claude "pushes its changes to a branch"; the Changes card compares against the base branch.
  Whether it can push straight to the default branch, or opens a pull request itself: Not found on these pages.
  Auto-fix watches a pull request for CI failures and review comments.
- URLs: https://code.claude.com/docs/en/cloud-environments (What carries over from your setup; Setup scripts vs. SessionStart hooks);
  https://code.claude.com/docs/en/settings (Settings in cloud sessions); https://code.claude.com/docs/en/claude-code-on-the-web

## 1b. Claude Code GitHub Actions (`anthropics/claude-code-action`)

- Does it run the repo's project hooks: Not found. The page says the action "runs Claude Code inside your repository's workflows",
  and the Run a skill section says to run `actions/checkout` first "so the skill files are available on the runner".
  The `settings` input takes "Claude Code settings, as a JSON string or a path to a settings JSON file".
  CLAUDE.md: "Claude follows these guidelines when creating PRs".
- Delivery: Claude can "push commits"; the app has Contents, Pull requests read and write. Whether it can push to a protected branch: Not found.
- CI on its commits: Quote: "GitHub doesn't trigger workflows on commits made with the default `GITHUB_TOKEN`." Do not pass `github_token: secrets.GITHUB_TOKEN`
  if CI must run; it then authenticates as the Claude GitHub App.
- Doc examples use `actions/checkout@v6` and `anthropics/claude-code-action@v1`.
- URL: https://code.claude.com/docs/en/github-actions

## 2. Cursor cloud agents (Grok Build app) - re-confirmed

Source: https://docs.grok.com/build/agents-window/hooks (read 2026-12-03). Matches `cursor-codex-hooks.md` section 2.
- Project hooks (`.cursor/hooks.json`) run. Team and enterprise-managed hooks run (Enterprise). User hooks do not.
  Quote: "User-level hooks (`~/.cursor/hooks.json`) are not available in cloud agents."
- Fail mode: the page gives no cloud-specific mode. General: crashes, timeouts and most non-zero exits allow the action; `failClosed: true` makes failures block.
- `failClosed` in cloud: not explicitly confirmed; the page lists no cloud exception. Dashboard (team) hooks take no per-hook options:
  "Dashboard hooks don't take per-hook options such as `failClosed` or `matcher`." Forum staff (2026-06-01, in the older note) said hooks fail open in cloud.
- Changed since: nothing differs from the older note.

## 3. Codex cloud tasks

Source: https://learn.chatgpt.com/docs/environments/cloud-environment (developers.openai.com/codex/cloud/environments redirects here, 308).
- AGENTS.md: Yes. Quote: "If your repo includes `AGENTS.md`, the agent uses it to find project-specific lint and test commands."
- `.codex/hooks.json` or any repo hook: Not found (still). Setup: "you can also provide a custom setup script", run before the agent phase.
- Delivery: a diff of changed files; "You can open a PR or ask follow-up questions." Merge is not automatic.
- Older note (hooks page): "Work Cloud with local computer access" supports only Global MCP hooks. Not confirmed to be the same mode as cloud tasks.
- Changed since: AGENTS.md was "Not found" in `cursor-codex-hooks.md` section 7; this page says the agent uses it.

## 4. GitHub Copilot coding agent ("cloud agent")

Source: https://docs.github.com/en/copilot/concepts/agents/coding-agent/risks-and-mitigations ; .../about-coding-agent
- Repo hooks: Not found. About page says only "Hooks can run commands during agent work for validation or logging"; it gives no path and does not say repo hooks load.
- Branch rules: Quote: "The agent is also subject to any branch protections and required checks for the working repository."
  It pushes to one branch, a new `copilot/` branch unless started from an existing pull request.
- Workflows: "By default, workflows are not triggered until Copilot cloud agent's code is reviewed"; a user with write access approves the run.
- Review: it "cannot approve or merge a pull request"; the user who requested the pull request cannot approve it.
- AGENTS.md: not mentioned on the about page.

## 5. Does the work reach the repo only as a pull request?

| Agent | Docs say |
| --- | --- |
| Claude Code on the web | Pushes to a branch; pull request creation and protected-branch push: Not found |
| claude-code-action | Pushes commits/opens PRs; CI runs only if not using `GITHUB_TOKEN` |
| Cursor cloud agent | Not read this session (see `cursor-codex-hooks.md`) |
| Codex cloud | Diff, then "open a PR"; no direct push stated |
| Copilot coding agent | Yes: `copilot/` branch, draft PR, branch protection and required checks apply |

CODEOWNERS applies to any pull request (see `github-codeowners-protection.md`); whether a given agent can push to a branch without one: Not found except Copilot.
