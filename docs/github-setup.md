# GitHub setup (layer 3)

The guard and the Stop gate run only where the agent runs. An agent in the cloud may
not run your project's hooks at all (table below). CI runs on every pull request,
whoever opened it. This layer has three parts:

- **CI** runs your verify command on Windows, Linux and macOS for each pull request
  and each push to `main`. It fails when the lessons register changes off a
  `lesson/*` branch (`check-lessons`), or when a protected instruction file holds a
  hidden or bidirectional character (`check-instructions`).
- **CODEOWNERS** asks a named person to review any change to an instruction file,
  a setting, a hook, the workflow or the register.
- **Branch protection** makes the CI check required, so a red pull request cannot
  merge.

## 1. Copy the files

| From the kit | To your repository |
| --- | --- |
| `kit/templates/github/workflows/verify.yml` | `.github/workflows/verify.yml` |
| `kit/templates/github/CODEOWNERS` | `.github/CODEOWNERS` |
| `kit/bin/check-lessons.mjs`, `check-instructions.mjs`, `guard-instructions.mjs` | `.claude/hooks/` |

In `CODEOWNERS`, replace each `@OWNER` with a user or team that has write access, and
add a line for each copy of the register listed under `copies` in
`.lessons-register.json`. Keep the kit's lines at the end of the file: in CODEOWNERS
the last line that matches a path wins
(`docs/research/github-codeowners-protection.md`, section 6).

`check-instructions.mjs` reads the guard to know which files are protected, so the
three scripts stay together in one folder. If you use the kit's settings template,
the guard is already in `.claude/hooks/`. If you keep them elsewhere, change the
workflow's `KIT:` line.

## 2. The checks in CI and in verify

The workflow runs `check-lessons` and `check-instructions` as their own steps, then
`npm run verify` for your own checks. The kit's checks live in the workflow file,
which the guard and CODEOWNERS cover, so a change to `package.json` cannot switch
them off in CI. If `.lessons-register.json` sets another `verify` command, put the
same command in the workflow's last step. If verify needs packages, add an install
step before it.

The Stop gate runs only your verify command, so add both checks to it too, for the
session:

```json
"scripts": {
  "verify": "node .claude/hooks/check-lessons.mjs && node .claude/hooks/check-instructions.mjs && npm test"
}
```

Replace `npm test` with your own checks. CI then runs the two kit checks twice; on
this repository each takes under a quarter of a second on Windows.

`check-instructions` lists your repository's files with git, tracked and untracked
but not ignored, and keeps the ones the guard protects: instruction files, settings,
skills, hooks, the register, its copies and the config. A tracked link to a folder is
followed, and each file under it is judged at its path through the link. It fails on
every code point Unicode marks `Default_Ignorable_Code_Point`: bidirectional controls
(U+202A to U+202E, U+2066 to U+2069, U+200E, U+200F, U+061C), zero-width characters
(U+200B to U+200D, U+2060, and U+FEFF after a file's first character), tags (U+E0000
to U+E007F), variation selectors, the soft hyphen and others, 4,174 in all. A person
does not see them, and an agent reads them
(`docs/research/github-codeowners-protection.md`, section 10). A whole emoji, such as
a family joined with U+200D or a flag spelled in tags, passes. It also fails on
control characters other than tab, line feed and carriage return: an escape code can
hide text in a terminal. It reads each file as UTF-8: a protected file that is not
valid UTF-8, holds a NUL byte, or has a `.gitattributes` `working-tree-encoding` fails
too, binary files included. What it does not catch: `docs/LIMITATIONS.md`, "GitHub
layer". Each problem is one line:

```
CLAUDE.md:2:18: U+202E RIGHT-TO-LEFT OVERRIDE is invisible and can hide or reorder the text an agent reads. Delete it.
```

## 3. Require the check on `main`

Branch protection needs a public repository or a paid plan. On GitHub Free, a personal
account's private repository gets 403 from both branch protection and rulesets. The
message: "Upgrade to GitHub Pro or make this repository public to enable this feature." After
an upgrade to GitHub Pro, branch protection could be set.

1. Merge the workflow into `main` and open one pull request, so the checks have run
   once. Their names are on the pull request's checks list:
   `verify (windows-latest)`, `verify (ubuntu-latest)`, `verify (macos-latest)`.
2. Save this as `protection.json` (it works the same in PowerShell, cmd and Git Bash):

   ```json
   {
     "required_status_checks": {
       "strict": false,
       "checks": [
         { "context": "verify (windows-latest)" },
         { "context": "verify (ubuntu-latest)" },
         { "context": "verify (macos-latest)" }
       ]
     },
     "enforce_admins": false,
     "required_pull_request_reviews": null,
     "restrictions": null
   }
   ```

3. Run, as a repository admin, with your owner and repository names:

   ```
   gh api -X PUT repos/OWNER/REPO/branches/main/protection --input protection.json
   ```

4. Check: `gh api repos/OWNER/REPO/branches/main/protection/required_status_checks`
   lists the three checks.

To keep a check running but not required, leave it out of `checks`. A required check
with no runner blocks every merge. On 2026-12-03, GitHub twice had no macOS runner for
this repository's job, so this repository requires `verify (windows-latest)` and
`verify (ubuntu-latest)` only.

The endpoint and its fields are from the REST docs
(`docs/research/github-codeowners-protection.md`, section 7). This repository ran
these steps on 2026-12-03 (`harness/sprint-06-eval.md`, "D6"). A body that sets both
`contexts` and `checks` fails with 422 (`More than one subschema in "oneOf"
matched`), so the body above sets `checks` only.

## 4. With one maintainer

GitHub says "Pull request authors cannot approve their own pull requests"
(`docs/research/github-codeowners-protection.md`, section 8). With "Require review
from Code Owners" on and one code owner, your own pull requests wait for a review
nobody can give. By default, branch protection does not apply to admins, so you can
still merge, but the rule then only adds a step. Require the verify check alone, as
above, until there is a second reviewer. Then set `required_pull_request_reviews` to
`{ "require_code_owner_reviews": true, "required_approving_review_count": 1 }`.

## 5. Which layer covers which agent

Sources: `docs/research/cloud-agents.md`; the guard is wired into Claude Code only
(`docs/decisions/0006-guard-tools-wired.md`). "Not found" means the vendor's docs do
not say.

| Agent | Kit hooks (guard, Stop gate) | CI and CODEOWNERS |
| --- | --- | --- |
| Claude Code on your machine | Yes, from the repo's `.claude/settings.json` or your user settings | Yes, on its pull request |
| Claude Code on the web, one repository | The repo's `.claude/settings.json` hooks load; PreToolUse and Stop are not named in the docs. Your user settings do not load | Yes, when its branch goes through a pull request |
| Claude Code on the web, in a project or with several repositories | No: the repo's hooks do not apply | Yes, when its branch goes through a pull request |
| Claude Code GitHub Action | Not found | Only when the workflow does not pass the default `GITHUB_TOKEN`: GitHub does not run workflows on its commits |
| Cursor (Grok Build), local or cloud | None: the kit ships no Cursor hook. Cloud agents run project hooks, not user hooks | Yes, on its pull request |
| Codex, local or cloud | None: the kit ships no Codex hook. Cloud tasks read AGENTS.md; repo hooks Not found | Yes, when its diff becomes a pull request |
| GitHub Copilot coding agent | Not found | Yes: "subject to any branch protections and required checks"; its workflows wait for a person with write access to approve them |

Whether these agents can push to `main` without a pull request is Not found, except
for Copilot, which pushes to its own `copilot/` branch.
