# 0004 — The guard asks on input it cannot read, and blocks when it fails

Date: 2026-12-02. Status: accepted.

## Context

Spec 02 R2.4: decide between fail-open and fail-closed for bad or missing hook input,
considering the hook's `onFailure` setting. The Claude Code docs say that by default a
hook that crashes, times out, cannot start, exits with a code other than 0 or 2, or
prints JSON that cannot be parsed lets the tool call go ahead. `"onFailure": "block"`
(Claude Code v2.1.295 or later) makes each of those block instead
(`docs/research/claude-code-hooks.md` §3, §4). Claude Code always sends well-formed
input, so bad input means something is broken.

## Decision

- Input the guard can read but cannot use gets "ask", with a reason that says the
  guard could not read the tool call. That covers input that is not JSON, not an
  object, with no `tool_name`, an edit tool with no file path, or no absolute `cwd`.
- A `.lessons-register.json` it cannot read or parse, or any other error while
  deciding, also gets "ask", with the error in the reason. While the config cannot be
  read, the register at its default path is still denied off a `lesson/*` branch, and
  a path under the register, a copy or the config is judged as that file, so an edit
  cannot turn the config into a folder (BUG-040).
- Every folder above the file that holds a `.git` counts as a repo root, as well as
  the top folder git reports, and the strictest answer wins. An edit to git's own files
  (`core.worktree`, or a `.git` file in a subfolder) can move the folder git reports;
  it cannot move the folders on disk (BUG-031). git looks up the branch of such a
  folder with `GIT_DIR` set to that folder's `.git`, so git cannot answer for any
  other repo (BUG-036). A first fix fenced git in with `GIT_CEILING_DIRECTORIES`
  instead; git splits that variable on `;` or `:`, so a folder name with one of them
  undid it (BUG-038). When git fails in such a folder, the repo exists and its branch
  is unknown: the register, its copies and the config are denied, with git's error in
  the reason. A git failure is never read as "not a repo".
- Edits to git's own files ask (spec 02, row added after round 3): a `.git` file,
  anything under a `.git` folder, and anything inside a gitdir with another name (a
  bare repo, `--separate-git-dir`, a worktree's gitdir; BUG-041). A gitdir is spotted
  by its own files (`HEAD` with `objects/` and `refs/`, or `HEAD` with `commondir`),
  not by asking git: the user's git config can make git refuse to answer, and a
  refusal must not read as "not a gitdir" (BUG-044). So a person sees the first
  edit-tool step of any attempt to change what git reports. git commands run through
  the shell are not judged (spec 02, "Known gap").
- The settings template sets `"onFailure": "block"`, so a crash, a timeout or a `node`
  that cannot start blocks the edit with Claude Code's own error.

## Why

The guard exists for the one edit nobody noticed. Failing open would let that edit
through without a word, which is the failure the kit is for. Failing hard (deny, or
exit 2) on every bad input would lock the session until someone removes the hook.
"Ask" keeps a person in charge of the edit and says what went wrong. What we gave up:
while the config is broken, every edit in that repo asks; and on Claude Code older than
v2.1.295 a crash still lets edits through.

## Alternatives considered

- Fail open, as this repo's dev hook does: silent, and wrong for a guard adopters rely on.
- Deny, or exit 2, on bad input: no way past it except editing the settings.
- Treat a git error as "not a repo": then the register would get "ask" where it must
  get "deny".

## How we know

`kit/test/guard-instructions.test.mjs`: "input the guard cannot read asks", "a config
the guard cannot parse asks for every edit", "an edit tool with no path asks", "a repo
git cannot read still denies the register", and the template test that checks
`onFailure`.
