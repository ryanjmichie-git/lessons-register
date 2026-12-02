---
name: propose-lesson
description: Turns a mistake into a team lesson, one line in the team's lessons register, on its own lesson/* branch for a person to approve. Use when someone says "make that a team lesson", "add a team lesson" or "remember this for the team", and when a reviewer or a report lists proposed lessons to add. Do not use for a personal preference or a note about how one person likes to work; that belongs in that person's own memory or user-level instructions, not in the team register.
---

# Propose a team lesson

The lessons register (`lessons/team-lessons.md` unless `lessonsPath` in
`.lessons-register.json` says otherwise) holds rules every agent in this repository
follows. It changes only on a `lesson/*` branch, through a pull request a person
approves. Hooks and the lesson check enforce that: if an edit to the register is
denied, you are not on a `lesson/*` branch. Never try to get around them.

## 1. Draft the line

- One line: `- <rule in the imperative>. Source: <where it was seen>.`
- The rule says what to do next time, not what went wrong.
- The source is something a teammate can open: an http(s) URL, a commit hash (7 to 40
  hex characters), or a `path:line` reference. "This chat" is not a source; if you
  have none, ask for one.
- Show the line to the person, and wait until they confirm it or change it.

## 2. Stop when it does not belong

Read the register first. Stop, tell the person, and change nothing when:

- a lesson already says the same thing (a duplicate): quote it;
- the new line contradicts a lesson (a conflict): quote both, and let the person
  decide which one stands;
- the register already holds 40 lessons (lines that start with `- ` or `* `): lessons
  must be merged first, or one that recurs turned into a check.

## 3. Without git

If the folder is not in a git repository (`git rev-parse --show-toplevel` fails), show
the line, then add it at the end of the lessons in the register. The permission prompt
for that edit is the person's approval; if they decline, stop. Skip steps 4 to 9.

## 4. Start from a clean working tree

`git status --porcelain` must print nothing. If it prints anything, stop and ask the
person to commit or stash their work first. Do not stash, commit or discard it yourself.

## 5. Branch from the base branch

- Note the current branch (`git branch --show-current`), to come back to it.
- The base branch is `baseBranch` in `.lessons-register.json`, else `main`.
- Make a slug from the rule: lowercase letters, digits and hyphens, at most 40
  characters.
- Run `git switch -c lesson/<slug> <base>`. If that branch exists, pick another slug.

## 6. Add the line

Add the line after the last lesson in the register. Change nothing else in the file.

## 7. Verify

Run the repository's verify command: `verify` in `.lessons-register.json`, else
`npm run verify`. If the lesson check says a copy or the `AGENTS.md` block does not
match the register, run the sync command it prints, then verify again. If verify still
fails, stop and show the output. Do not weaken a check to get past it.

## 8. Commit

Stage the register and the files the sync command wrote, nothing else. Commit with a
message such as `Add team lesson: <the rule, shortened>`.

## 9. Ask, then switch back

- Ask the person before you push the branch or open a pull request. Do neither
  without a clear yes.
- Switch back to the branch you noted in step 5 (`git switch <branch>`), after the
  pull request or after a no. The lesson stays on `lesson/<slug>` until a person merges
  its pull request.
