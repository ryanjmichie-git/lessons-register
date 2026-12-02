# How Claude Code, Cursor (Grok Build desktop app) and Codex load instructions and skills

Read on 2026-12-02. Pages were read through a page-fetch tool that returns processed
text, so quotes are the wording as returned, not checked against raw HTML. Facts only.
GROK-HOST = fact from docs.grok.com/build, which the maintainer treats as Cursor's docs
(see `cursor-grok-build.md`). Only the desktop app (Agents Window) is covered; the
Grok Build terminal app (TUI) is out of scope.
Changed since: nothing contradicts `claude-code-hooks.md` §10 (AGENTS.md v2.1.277+),
`cursor-codex-hooks.md` §3 or §6 (32 KiB, fallback names). Newly found since those
notes: Cursor "@file" wording (Q6), Cursor skills folders (Q7), Codex skills (Q9),
Claude Code `claude-md-and-agents-md` setting value (Q2).
Second fetch by the main session (2026-12-02), same wording: the Q6 "not inlined" sentence
and the Q7 compatibility-folders sentence.

## Claude Code

### Q1. CLAUDE.md `@path` imports
Source: https://code.claude.com/docs/en/memory
- Relative to: the importing file, not the working directory.
  > "Relative paths resolve relative to the file containing the import, not the working directory."
  Absolute paths also allowed: "Both relative and absolute paths are allowed."
- Depth: "Imported files can recursively import other files, with a maximum depth of four hops."
- Outside the project: allowed, but an approval dialog applies.
  > "An import in a project-level memory file is external when its path resolves outside your working directory"
- Approval: "The first time Claude Code encounters external imports in a project, it shows an approval dialog listing the files." If declined, imports stay disabled and the dialog does not appear again. User-scope files (`~/.claude/CLAUDE.md`) load imports without the dialog.
- Code spans and blocks: ignored.
  > "Import parsing skips Markdown code spans and fenced code blocks."
  Writing `@README` outside backticks imports the file.
- Paths with spaces: backslash before each space; quoted paths are not imported.
- Imports do not save context: "imported files load together with the CLAUDE.md that imports them."
- Sharing AGENTS.md, documented form:
  > "putting an `@AGENTS.md` import in a `CLAUDE.md` next to it."
  Example in the docs: `@AGENTS.md` on the first line, Claude-specific text below it.
- An `AGENTS.md` read through the setting differs: an out-of-directory `@path` import "Loads only if you already approved external imports for this project, with no prompt".

### Q2. CLAUDE.md and AGENTS.md both present
Source: https://code.claude.com/docs/en/memory (section "AGENTS.md")
- Default: only CLAUDE.md files load.
  > "An `AGENTS.md` and a `CLAUDE.md` or `CLAUDE.local.md` in your working directory or above it | Your `CLAUDE.md` files only"
- AGENTS.md is read on its own only when none of `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md` exists in the working directory or above.
- Version: "Reading `AGENTS.md` directly requires Claude Code v2.1.277 or later." Before v2.1.281 some sessions (Bedrock, telemetry disabled) read CLAUDE.md only.
- If CLAUDE.md imports AGENTS.md: "Your `CLAUDE.md`, with `AGENTS.md` included through the import".
- Setting: **Project instructions**, with values `claude-md-or-agents-md` (default), `claude-md-and-agents-md`, `claude-md`, `managed-only`.
  > "`claude-md-and-agents-md` | Your `CLAUDE.md` and `AGENTS.md` files together"
  The settings-file key name for this: Not found in the text read (page shows the label and values).
- Built-in plugin can be disabled via `/plugin`; then AGENTS.md is not read directly.
- Size: "target under 200 lines per CLAUDE.md file" (guidance, not a cap).

### Q3. Skills
Source: https://code.claude.com/docs/en/skills (first 100,000 of 112,240 characters read in full; last 12,240 read for troubleshooting content)
- Project location: `.claude/skills/<skill-name>/SKILL.md`. Also personal `~/.claude/skills/<skill-name>/SKILL.md`; nested `<subdir>/.claude/skills/<skill-name>/SKILL.md`, which "don't load at startup".
- Frontmatter: "All fields are optional. Only `description` is recommended." Unrecognized fields are ignored without error. Documented fields:
  `name`, `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license`, `compatibility`.
  - `disable-model-invocation`: `true` prevents Claude from loading the skill automatically.
  - `user-invocable`: `false` hides it from the `/` menu.
  - `allowed-tools`: tools usable without permission prompts during the invoking turn.
  - `license`, `compatibility` (up to 500 characters): accepted, not acted on.
- `name`: defaults to the directory name. No length limit and no lowercase/hyphen rule found. Refused: zero-width, control, private-use and direction-changing characters, `<` or `>`, unusual blanks, leading or trailing spaces.
  > "Claude Code refuses a command name or a frontmatter `name` that contains characters such as these."
- `description`: no required length. Cap on listing text:
  > "each entry's combined text is capped at 1,536 characters regardless of budget."
  (description plus `when_to_use`; configurable with `skillListingMaxDescChars`.) `<` and `>` display as `&lt;` `&gt;`.
- Loading: descriptions are always in context; body loads on invoke.
  > "skill descriptions are loaded into context so Claude knows what's available, but full skill content only loads when invoked."
  `disable-model-invocation: true` removes the description from context. Listing budget is 1% of context window; overflow drops descriptions of least-used skills first.
- Invoking: "the directory name, or the frontmatter `name` when you set one, becomes the command you type." Type `/skill-name`.
- `.agents/skills/`: Not found. The string `.agents` is absent from the skills page text.
- Malformed YAML: "Claude Code loads the skill body with empty metadata", so `/skill-name` works but description matching does not.

## Agent Skills open standard

### Q4. agentskills.io specification
Source: https://agentskills.io/specification

| Key | Required | Constraint (as stated) |
| --- | --- | --- |
| `name` | Yes | 1-64 chars; unicode lowercase alphanumeric and hyphens; no leading/trailing/consecutive hyphens; must match parent directory name |
| `description` | Yes | 1-1024 chars, non-empty; what it does and when to use it |
| `license` | No | license name or bundled license file |
| `compatibility` | No | 1-500 chars |
| `metadata` | No | map of string keys to string values |
| `allowed-tools` | No | space-separated string of pre-approved tools; "Experimental" |

> "Experimental. Support for this field may vary between agent implementations"

Other: "Keep your main `SKILL.md` under 500 lines." Directories `scripts/`, `references/`, `assets/` are optional.

## Cursor = Grok Build desktop app (GROK-HOST)

### Q5. Project instruction files
Source: https://docs.grok.com/build/agents-window/rules (GROK-HOST)
- AGENTS.md: root and subdirectories.
  > "Grok Build supports AGENTS.md in the project root and subdirectories."
  Nested files are "combined with parent directories, with more specific instructions taking precedence."
- `.cursor/rules/`: "Project rules must use the `.mdc` extension." Plain `.md` there is ignored by the desktop app.
- Frontmatter keys: `description`, `globs`, `alwaysApply`.
- Rule types: Always Apply (`alwaysApply: true`); Apply Intelligently (by `description`); Apply to Specific Files (by `globs`); Apply Manually (@-mentioned in chat).
- `CLAUDE.md` and `.cursorrules`: Not found on the page.
  (Secondary, not opened, from `cursor-codex-hooks.md`: search summaries said `.cursorrules` is legacy but supported and CLAUDE.md is read. Unverified.)
- Size limit: no hard limit. Guidance: "Keep rules under 500 lines".

### Q6. Includes inside a rule or AGENTS.md
Source: https://docs.grok.com/build/agents-window/rules (GROK-HOST)
- Rules: an `@file` reference does not inline the file.
  > "The file's contents are not inlined into the prompt, and this is the same in the editor, the Grok Build TUI, and Cloud Agents."
  The agent reads the referenced file with its tools when it needs the content. Text that must always be in context goes in the rule body.
- AGENTS.md: the page does not say whether `@file` references work. Not found.

### Q7. Skills and commands
Source: https://docs.grok.com/build/agents-window/skills (GROK-HOST)
- Desktop app supports SKILL.md skills; each skill is a folder with `SKILL.md`, may sit in category subfolders.
- Project folders: `.agents/skills/` and `.cursor/skills/`, discovered anywhere in the repo. User: `~/.agents/skills/`, `~/.cursor/skills/`.
- Compatibility folders:
  > "For compatibility, Grok Build also loads skills from Claude and Codex directories: `.claude/skills/`, `.codex/skills/`, `~/.claude/skills/`, and `~/.codex/skills/`."
- Frontmatter: `name` (required; "Lowercase letters, numbers, and hyphens only. Must match the parent folder name."), `description` (required), `paths`, `disable-model-invocation`, `icon`, `color`, `metadata`.
- Triggering:
  > "By default, skills are automatically applied when the agent determines they are relevant."
  Manual: "Skills can also be manually invoked by typing `/` in Agent chat and searching for the skill name." `disable-model-invocation: true` makes a skill manual-only.
- Commands, `.cursor/commands/*.md`: Not found. The skills page does not link a commands page, and docs.grok.com/build/agents-window/commands returned 404. The only command docs found are plugin commands (https://docs.grok.com/build/agents-window/reference/plugins): "Commands support `.md`, `.mdc`, `.markdown`, and `.txt` extensions." Frontmatter `name`, `description`; plugin-root `commands/` folder. How they are invoked: Not covered. `/migrate-to-skills` converts slash commands to skills (mentioned on the skills page).
- A search snippet (secondary, not opened) mentioned user-level commands in `~/.agents/commands/`; it mixed in TUI pages. Unverified.

## Codex

### Q8. AGENTS.md
Source: https://learn.chatgpt.com/docs/agent-configuration/agents-md (developers.openai.com/codex/guides/agents-md returns 308 to it)
- Discovery: global first (`~/.codex`: `AGENTS.override.md` if present, else `AGENTS.md`; "Codex uses only the first non-empty file at this level."). Then project root down to the current directory; per directory checks `AGENTS.override.md`, `AGENTS.md`, then fallback names; at most one file per directory.
- Merge: concatenated root downward, joined by blank lines; files closer to the current directory come later and override earlier guidance.
- Size: `project_doc_max_bytes`, default 32 KiB. Codex "stops adding files once the limit is reached"; empty files skipped.
- Fallback names: `project_doc_fallback_filenames` in config (for example `TEAM_GUIDE.md`, `.agents.md`).
- Import or include of another file: Not found.
- `CLAUDE.md` is not read unless listed in `project_doc_fallback_filenames` (inferred only from "Filenames not on the list are ignored"; the docs do not name CLAUDE.md).

### Q9. Skills
Source: https://learn.chatgpt.com/docs/build-skills (developers.openai.com/codex/skills returns 308 to it)
- Repo location: `.agents/skills`; Codex checks the current directory, a parent folder, and the repository root. User: `$HOME/.agents/skills`. Admin: `/etc/codex/skills`. Bundled system skills (for example `skill-creator`).
- Frontmatter: "The file needs two keys, `name` and `description`" (summary wording). Other keys: Not found.
- Trigger: explicit mention (`$` or `/skills` in Codex CLI and IDE; `@` in ChatGPT); implicit when the task matches the description.
  > "Include the skill directly in your prompt." (explicit)
- `agents/openai.yaml`: optional; UI metadata, invocation policy, tool dependencies. `policy.allow_implicit_invocation` defaults to `true`; at `false`, explicit `$skill` still works.
- `.claude/skills/`: Not found. The page does not mention the path.
