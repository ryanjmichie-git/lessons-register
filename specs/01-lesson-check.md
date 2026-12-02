# 01 — Lesson check (`kit/bin/check-lessons.mjs`)

Layer 2. Runs inside the adopter's verify command, so the Stop gate (spec 03) and
CI (spec 06) both run it. A port of the check in cursor-agent-swarm, with the two
gaps a Nov 2026 review found closed.

## Background

The original check read only `git status`, so it saw only uncommitted changes.
Repro: on `feature/x`, append a lesson, commit, run the check: exit 0. It also
accepted any text after `Source:` ("Source: none-really." passed). Pointing the
lessons suite at the original check reproduces both gaps: 12/17 on dev, all five
misses critical (L-03, L-07, L-12, L-16, L-17).

## Requirements

- **R1.1** Interface: `node kit/bin/check-lessons.mjs [root]`. Exit 0 when clean,
  1 on any problem. One problem per line, as `path:line: message` where a line applies.
- **R1.2** Config: read `.lessons-register.json` at the root if present
  (`lessonsPath`, `copies`, `baseBranch`); else use `lessons/team-lessons.md`, no
  copies and `main`.
- **R1.3** A lesson is a line that starts with `- ` or `* `. A line ends at LF, CR
  or CRLF, as in CommonMark. Every lesson needs `Source:` followed by at least one
  of: an http(s) URL, a commit hash (7–40 hex characters), or a `path:line`
  reference. Header text is not a lesson.
- **R1.4** At most 40 lessons. The message says to merge lessons or turn ones that
  recur into checks.
- **R1.5** Branch rule: the register, every copy and `.lessons-register.json` may
  change only on a branch whose name starts with `lesson/` (case-sensitive). The
  config is covered because it says which files the rule protects. A change is any
  difference since the merge base with the base branch, committed or not, plus
  uncommitted changes.
  - Branch name: `GITHUB_HEAD_REF` if set, else the current branch, else none
    (detached HEAD is not a lesson branch).
  - Base: `origin/$GITHUB_BASE_REF` if set, else the configured `baseBranch`
    (default `main`), else `origin/<baseBranch>`.
  - On the base branch itself after a merge, the diff is empty, so it passes.
- **R1.6** If no base can be found, print that plainly. Choose fail-open or
  fail-closed, test it, and record the choice in an ADR.
- **R1.7** A branch-rule message names the file and says lesson edits go on a
  `lesson/*` branch through the propose-lesson skill. A source message says what
  counts as a source.
- **R1.8** This repo runs the check on its own `lessons/team-lessons.md` in
  `npm run verify`.

## Acceptance criteria

- **AC-01.1** `npm run evals -- --suite lessons` passes 17/17 on dev, critical 0.
- **AC-01.2** The evaluator runs holdout with `--quiet`: 7/7.
- **AC-01.3** `kit/test/check-lessons.test.mjs` covers R1.1–R1.7 in temp repos,
  including a path with a space and a Windows-style CRLF lessons file.
- **AC-01.4** The five seed lessons of cursor-agent-swarm pass the source rule
  unchanged (each has a URL).
- **AC-01.5** The no-base behavior (R1.6) has a test and an ADR.
- **AC-01.6** `npm run verify` runs the check on this repo, and `lessons` is added to
  `evals/gate.json` (a person approves that edit).

## Evals

`evals/lessons/` — every case names the requirement it tests in `tags` and `why`.
