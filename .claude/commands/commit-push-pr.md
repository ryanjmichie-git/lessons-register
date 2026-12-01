---
description: Commit the current work, then (after I approve) push the branch and open a pull request
disable-model-invocation: true
---

## Current state

!`git status --short --branch`
!`git diff --stat HEAD`
!`git log --oneline -5`

1. Run `npm run verify`. If it fails, stop and show me why.
2. Commit any remaining changes with a conventional subject (`feat:`, `fix:`, `test:`,
   `eval:`, `docs:`, `chore:`) and a body that says what changed and which subagents
   did the work. Never commit anything under `workspace/` or `.claude/logs/`.
3. Show me the branch, the commits since `main`, and a draft PR title and body (what,
   why, the eval score lines, and anything not verified). **Ask before you push.**
4. After my yes: `git push -u origin <branch>`, then `gh pr create` with that title and
   body. Show me the PR link.
