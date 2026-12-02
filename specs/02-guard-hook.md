# 02 — Guard hook (`kit/bin/guard-instructions.mjs`)

Layer 1. A Claude Code PreToolUse hook on the file-edit tools. It decides before an
edit lands, in any folder, git or not.

## Interface

The module exports a pure function and also runs as the hook when executed:

```js
export function decide(ctx) // -> { decision: "allow" | "ask" | "deny", reason?: string }

ctx = {
  toolName: "Edit" | "Write" | "NotebookEdit" | "Read" | "Bash" | string,
  filePath?: string,               // absolute, as Claude Code sends it
  toolInput?: object,              // the rest of tool_input, if useful
  cwd: string,
  platform: "win32" | "darwin" | "linux",
  home: string,
  git: { isRepo: boolean, root?: string, branch?: string | null },
  config?: { lessonsPath?: string, copies?: string[], guardPath?: string }
}
```

`decide` does no I/O, so the eval runner calls it directly with any platform. The
CLI part builds `ctx` (stdin JSON, `os.homedir()`, git root and branch for the
file's folder, `.lessons-register.json`) and prints the hook output.

## Decision table

| File | Situation | Decision |
| --- | --- | --- |
| The register or a configured copy | Git repo, branch starts with `lesson/` | allow |
| The register or a configured copy | Git repo, any other branch or detached HEAD | deny, reason points to the propose-lesson skill |
| The register or a configured copy | Folder that is not a git repo | ask (no pull request can approve it) |
| `.lessons-register.json` | Git repo, any branch that does not start with `lesson/`, or detached HEAD | deny, as spec 01 R1.5; reason points to a `lesson/*` branch |
| `.lessons-register.json` | Git repo, branch starts with `lesson/` | ask: it also sets `verify` and `guardPath`, so a person confirms even here |
| `.lessons-register.json` | Folder that is not a git repo | ask |
| `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `AGENTS.override.md`, `.cursorrules`, `.mcp.json`, `.claude.json`, a `.git` file (any folder); any file under `.git/`, `.claude/skills/`, `.claude/agents/`, `.claude/commands/`, `.claude/rules/`, `.claude/hooks/`, `.claude/output-styles/`, `.claude/workflows/`, `.claude/plugins/`, `.cursor/skills/`, `.agents/skills/`, `.codex/`; `.claude/settings.json`, `.claude/settings.local.json`; `.cursor/rules/**`, `.cursor/hooks.json`; `.github/workflows/**`, `.github/CODEOWNERS`; the guard script itself (`config.guardPath`) — in a repo, in the user's home, or in any folder | Anywhere | ask, so a person confirms each edit |
| Anything else, or a tool that does not edit files | Anywhere | allow (no output) |

Confirm the list against current docs before you encode it (Codex and Cursor may
load more files; the docs-researcher records what each tool loads).

## Requirements

- **R2.1** `decide` follows the table. The register path comes from
  `config.lessonsPath` (default `lessons/team-lessons.md`), relative to the git root
  (or `cwd` outside git). The config file is `.lessons-register.json` in that same
  folder.
- **R2.2** Paths: resolve `..` and `.`; on Windows, match case-insensitively and
  accept `\`, `/` and mixed separators. On Windows, in the order Windows uses: `.` and
  `..` are resolved first, so `.:x\..` cancels out; then a path part with a stream or
  type after a colon (`CLAUDE.md:notes`, `.codex::$INDEX_ALLOCATION`) is judged as the
  name before the colon. Git branch names stay case-sensitive.
- **R2.3** The CLI prints `hookSpecificOutput` JSON with `permissionDecision` and a
  `permissionDecisionReason` for ask and deny. For allow it prints nothing (R0.5).
- **R2.4** Bad or missing input: decide between fail-open and fail-closed (consider
  the hook's `onFailure` setting in current Claude Code), test it, record an ADR.
- **R2.5** The template in `kit/templates/claude/settings.json` registers the hook in
  exec form (`"command": "node"`, `"args": ["…/guard-instructions.mjs"]`) on the
  current file-edit tool names. Confirm the names and the Windows shell behavior in
  the hooks docs first.
- **R2.6** Permission rules vs hook: the docs say to use the permission system for
  hard limits, but `Edit(path)` rules cannot see the branch or whether a folder is a
  repo. Decide whether the kit ships permission `ask` rules for the instruction
  paths as well as the hook, and record the reasoning in an ADR. This is the
  "hooks vs instructions vs architecture" question the docs must answer plainly.
- **R2.7** Find out, from the docs, what an "ask" decision does in each permission
  mode (default, acceptEdits, auto, dontAsk, bypassPermissions) and in `claude -p`.
  Put the answer in `docs/LIMITATIONS.md`.
- **R2.8** Cursor and Codex: find out whether each has a documented event that fires
  before a file edit. Wire the same script only where that is documented; otherwise
  say which layers cover that tool.
- **R2.9** Speed: `decide` under 5 ms per call; the CLI under 300 ms on Windows,
  git calls included. Measure; record in HANDOFF.md.

## Known gap (state it in the docs)

The hook sees file-edit tools, not shell commands such as `echo >> CLAUDE.md`. In a
repo, layers 2 and 3 catch shell writes to the register; outside a repo, only
recovery does. Do not try to parse shell commands.

## Acceptance criteria

- **AC-02.1** `npm run evals -- --suite guard` passes 68/68 on dev, critical 0.
- **AC-02.2** The evaluator runs holdout with `--quiet`: 17/17.
- **AC-02.3** `kit/test/guard-instructions.test.mjs` runs the CLI with stdin
  fixtures: exact JSON for ask and deny, nothing for allow, reasons that tell the
  agent what to do instead.
- **AC-02.4** Bad-input behavior (R2.4) has tests and an ADR.
- **AC-02.5** `docs/research/claude-code-hooks.md` cites the docs for the input
  fields, decision values, permission modes and Windows shell behavior.
- **AC-02.6** `docs/research/cursor-codex-hooks.md` exists, and an ADR records what
  the kit wires for each tool.
- **AC-02.7** An ADR records the permission-rules-vs-hook decision (R2.6).
- **AC-02.8** The R2.9 timings are measured and recorded.
- **AC-02.9** Dogfood: after AC-02.1–02.4 pass, this repo's `.claude/settings.json`
  runs the kit guard in place of the lessons rule in `scripts/dev/protect-harness.mjs`
  (a person approves the settings edit), and `guard` joins `evals/gate.json`.

## Evals

`evals/guard/` — dev 68 cases, holdout 17. Every case says why it exists.
`/redteam guard` proposes new cases; see `evals/README.md`.
