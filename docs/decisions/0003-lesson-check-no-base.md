# 0003 — The lesson check fails closed when it finds no base

Date: 2026-12-01. Status: accepted. Amended the same day after the sprint 01
evaluation (BUG-004, BUG-005, BUG-019): what happens with no commit, no register, or
no git.

## Context

R1.5 compares the register and its copies with their merge base against a base
branch: `origin/$GITHUB_BASE_REF` if set, else the configured `baseBranch` (default
`main`), else `origin/<baseBranch>`. R1.6 asks what the check does when none of these
exists. That happens:

- in CI with the default `fetch-depth: 1`. actions/checkout fetches one commit, and
  its docs do not promise any `origin/` ref (`docs/research/github-actions-refs.md`,
  sections 3 and 4);
- in a repo whose base branch is not `main` and that has no config;
- in a repo with no commit yet;
- in a folder that is not a git repository. The spec does not cover this case; it
  is decided here.

## Decision

When no base is found, the check exits 1 with one line. The line names the refs it
tried and how to fix it: fetch the base branch, set `baseBranch` in
`.lessons-register.json`, or set `fetch-depth: 0` in CI.

- **No commit at HEAD** (a folder that is not a git repository, a repo before its
  first commit, or a new orphan branch): exit 1 with one line that says the check
  found no commit and must run on a branch that has one. If neither the register, a
  copy nor the config exists, and no branch, tag or remote ref names a commit (or
  the folder is not a git repository), the check passes. In a repo where one does,
  a branch with no commit fails even without a register, with or without a base: it
  may have deleted it. A commit that only the reflog or `FETCH_HEAD` still holds
  does not count; that state is local only, and the branch's first commit then
  fails for want of a base.
- **A repo with commits, no base and no register file:** still exit 1. Without the
  base, the check cannot tell a register that never existed from one this branch
  deleted.
- **git not installed:** exit 1 with a line that says git was not found.
- **git cannot read the repository or a stored file** (an unknown repository
  format, a missing object): exit 1 and say so. A git failure never counts as "the
  file is not there".
- **A `lesson/*` branch:** the branch rule allows the change, so the check does not
  look for a base.

## Why

For an agent that runs in the cloud, CI may be the only layer that runs (spec 00,
layer 3). If the check failed open, a shallow CI checkout would pass every register
change, and nobody would see that the branch rule had been switched off. Failing
closed is fixed with one config line, and the message names it.

What we give up: a repo whose base branch is `master` or `trunk` fails until it sets
`baseBranch`, and a folder without git cannot use the check.

## Alternatives considered

- Fail open with a warning: nobody reads warnings in CI logs, so the rule would stop
  without notice.
- Check only uncommitted changes when there is no base: that is the original check's
  gap (spec 01, Background). Committed edits would pass.
- Fetch the base branch from inside the check: the check would need the network,
  sometimes credentials, and it would change the repo it checks.

## How we know

`kit/test/check-lessons.test.mjs`: "no base branch found: fail closed, name the bases
tried and how to fix it", "a lesson/* branch needs no base", "a register with no git
history fails closed and says what to do", "no register and no git history: nothing
to check", "a repo with no commit and no register: nothing to check", "git not
found: say so", "BUG-009: a git failure is not taken for a deleted register",
"BUG-012: commits but no base and no register file: fail closed", "BUG-016: a
branch with no commit yet fails when the base branch exists" and "BUG-019: a branch
with no commit yet fails in a repo that has commits, even with no base".
