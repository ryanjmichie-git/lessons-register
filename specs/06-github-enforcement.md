# 06 — GitHub enforcement (layer 3)

Local hooks run only where the agent runs. A cloud agent may not run the adopter's
project hooks at all. CI runs on every pull request, whoever opened it.

## Requirements

- **R6.1** `kit/templates/github/workflows/verify.yml`: on `pull_request` and on push
  to `main`; matrix `windows-latest` and `ubuntu-latest` (add `macos-latest` if it adds
  little time); Node 24; `fetch-depth: 0` so the lesson check can find the merge
  base; runs the verify command. Current major versions of the actions; no
  deprecation warnings.
- **R6.2** `kit/templates/github/CODEOWNERS` covers the register and its copies,
  `.claude/**`, `.cursor/**`, every `AGENTS.md`, `CLAUDE.md` and `SKILL.md`, the hook
  scripts, the workflow, and CODEOWNERS itself.
- **R6.3** Branch protection is a repo setting, not a file. The docs give the steps
  and the exact `gh api` command. They also say: a solo maintainer cannot approve
  their own pull request, so "require review from code owners" blocks them; require
  the verify check alone until there is a second reviewer.
- **R6.4** `kit/bin/check-instructions.mjs` fails when a protected instruction file
  contains invisible or bidirectional Unicode control characters (the "rules file
  backdoor" pattern). It runs in verify.
- **R6.5** The `docs-researcher` confirms which cloud agents run project hooks
  (Claude Code on the web, Cursor background agents, Codex cloud) and the docs say
  which layers cover each.
- **R6.6** This repo's own `.github/workflows/verify.yml` stays in step with the template.

## Acceptance criteria

- **AC-06.1** A test checks the workflow template for the trigger, matrix, Node
  version, `fetch-depth: 0` and the verify step (plain text checks; no YAML library).
- **AC-06.2** `kit/test/check-instructions.test.mjs` plants U+202E and U+200B in
  fixture files and expects a failure with the file and line; clean files pass.
- **AC-06.3** After a person approves a push: CI is green on every OS in the
  matrix, and a throwaway branch that edits the register off `lesson/*` fails CI.
  Close that branch afterward.
