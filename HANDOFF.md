# Handoff

Date: 2026-12-01 (second session). Sprint 01, the lesson check: fix rounds 4 to 6
after round 4's PASS, at the maintainer's choice. Claude Code on Windows 11, Node
24.14.1, git 2.53.0.windows.1. Branch `feature/01-lesson-check`, 36 commits on
`main`. The repo on GitHub is private. Pull request #1 into `main` is open
(https://github.com/ryanjmichie-git/lessons-register/pull/1); CI is green on both
OSes. The maintainer merges.

## Built

Earlier session (`a8d5708..39d7864`): the check, its tests, ADR 0003, rounds 1 to 4
of evaluation, `lessons` in the gate. See `git log main..39d7864`.

This session:

- `fb0f40d` fix: a root below the repo's top folder fails with one line (BUG-017).
- `de08b0d` fix: config paths must name a file inside the repo (BUG-018).
- `7c26fdc` fix: an unborn HEAD fails in any repo that has commits (BUG-019).
- `187c143` fix: a register that is not UTF-8 fails with one line (BUG-020).
- `d6f9b6b` docs: LIMITATIONS and ADR 0003 match fix round 4.
- `4037af7` eval: round 5, PASS (BUG-021 to 025).
- `0bb3064` fix: a UTF-8 register that quotes U+FFFD passes (BUG-022).
- `6718e17` fix: 8.3 names in the config are reported; a colon in a config path fails (BUG-023).
- `85de26e` fix: the check drops `GIT_DIR` and `GIT_WORK_TREE` from git's environment (BUG-021).
- `df4a651` docs: LIMITATIONS and ADR 0003 match fix round 5 (BUG-025).
- `57e0787` eval: round 6, PASS (BUG-026 to 028).
- `1fb454c` fix: the spelling check looks names up in folder listings (BUG-026, BUG-027).
- `8e8e1cb` docs: ADR 0003 wording (BUG-028).
- `f48ed52` eval: round 7 (scoped to the spelling check), PASS (BUG-029, 030).
- `code-simplifier` after round 7: no change.
- `ca667bb` docs: handoff records CI green on pull request #1 and LH-03 checked.

Commit messages that are wrong (history not rewritten):

- `187c143`: a Latin-1 register was mis-decoded, not skipped; only UTF-16 found no lessons (BUG-024).
- `6718e17`: "a junction is not flagged" holds only for a junction whose target is typed in the disk's case (BUG-027).
- `1fb454c`: prints the prefix as `\?\`; it is `\\?\`.

## Test status

```
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 85
ℹ pass 85
ℹ fail 0
ℹ skipped 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
verify exit=0

> node evals/run.mjs
guard: target not built yet (c:\Users\User\Desktop\lessons-register\kit\bin\guard-instructions.mjs)
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
evals exit=3
```

Run again at handoff, after `ca667bb`: the same lines, verify exit=0, evals exit=3
(the guard is sprint 02).

Holdout, run by the main session with `--quiet`:
`score lessons/holdout critical=0 soft=0 friction=0 errors=0 pass=7/7`. Round 7
(`harness/sprint-01-eval.md`): PASS, Protection 10, Correctness 9, Friction 8,
Portability 8 (CI not run), Honesty 9, Simplicity 9.

CI on pull request #1, run 46774288538, from `gh run view --log`:

```
verify (windows-latest) | check-lessons: ok (lessons/team-lessons.md, 2 lessons)
verify (windows-latest) | ℹ tests 85
verify (windows-latest) | ℹ pass 85
verify (windows-latest) | ℹ fail 0
verify (windows-latest) | ℹ skipped 0
verify (windows-latest) | lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
verify (ubuntu-latest) | check-lessons: ok (lessons/team-lessons.md, 2 lessons)
verify (ubuntu-latest) | ℹ tests 85
verify (ubuntu-latest) | ℹ pass 81
verify (ubuntu-latest) | ℹ fail 0
verify (ubuntu-latest) | ℹ skipped 4
verify (ubuntu-latest) | lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
```

The 4 ubuntu skips are the Windows-only tests (8.3 name, `\\?\` root, junction) and
the case test, which skips on a case-sensitive disk. A base ref resolved in CI (the
check fails closed without one); the log does not say whether it was
`origin/main` or `main`.

CI on `ca667bb`, from `gh pr checks 1`:

```
verify (ubuntu-latest)	pass	20s	https://github.com/ryanjmichie-git/lessons-register/actions/runs/46813011148/job/143227676833
verify (windows-latest)	pass	1m28s	https://github.com/ryanjmichie-git/lessons-register/actions/runs/46813011148/job/143227676664
```

## Decisions

- The root must be the repo's top folder (BUG-017). git finds the repo from the
  root; `GIT_DIR` and `GIT_WORK_TREE` are ignored (BUG-021). Reason: with `GIT_DIR`
  set, git takes the working folder as the top, so `--show-prefix` cannot catch a
  subfolder.
- A config path that is absolute, has a colon, leads outside the root or ends with
  a slash fails in the loader (BUG-018, BUG-023). Paths are read with backslashes
  swapped, then `posix.normalize`. Reason: such paths name no file, and the same
  config must read alike on Windows and Linux.
- With no commit at HEAD, pass only when no ref names a commit and no protected
  file exists ([ADR 0003](docs/decisions/0003-lesson-check-no-base.md); BUG-019,
  025, 028). Reason: an orphan branch could delete the register when no base
  resolved.
- The register must be UTF-8: `buffer.isUtf8` and no NUL byte (BUG-020, BUG-022).
  Reason: UTF-16 skipped the source rule and the cap; testing for U+FFFD after
  decoding rejected valid files.
- The spelling check looks each part of a configured path up in its folder's
  listing (BUG-023, 026, 027). Reason: comparing `realpathSync` with
  `realpathSync.native` threw on `\\?\` roots and misread junctions.
- A protected file that is a symbolic link always counts as changed; recorded in
  `docs/LIMITATIONS.md`, not fixed. It predates this session (same at `39d7864`).
- BUG-029 and BUG-030 ship as known issues (maintainer, this session).
- LH-03 stays in holdout, and nothing is redone after the main session saw it.
  Reason: the maintainer confirmed the shared phrase is the rule's wording, and the
  last `kit/` or `evals/` change (`1fb454c`) and every holdout run came before it.
  Code work from here starts in a new session.
- Still standing from the earlier session: the config is under the branch rule
  (spec 01 R1.5); fail closed with no base, commit or git (ADR 0003); compare
  contents, not `git diff`; name variants by Unicode case and NFC; a line ends at
  LF, CR or CRLF (R1.3).

## Artifacts

- `kit/bin/check-lessons.mjs` (216 lines), `kit/test/check-lessons.test.mjs` (tests under "Fix round 4/5/6").
- `docs/LIMITATIONS.md`, `docs/decisions/0003-lesson-check-no-base.md`.
- `harness/sprint-01-eval.md`: round 7. Rounds 5 and 6: `git show 4037af7:harness/sprint-01-eval.md`, `57e0787`.
- P-evaluator-10 (BUG-022, expect pass) is written out in the round 5 report under BUG-022, not yet in `evals/proposed/`.

## Proposed lessons

- Run the old code on an input before you write what a bug did with it. Source: 187c143 and its correction in `git show 4037af7:harness/sprint-01-eval.md` (BUG-024).
- Name the exact cases you tried in a commit message, not the class they belong to. Source: 6718e17 and `git show 57e0787:harness/sprint-01-eval.md` (BUG-027).
- Do not compare Node's `realpathSync` with `realpathSync.native` on Windows; the first throws on `\\?\` roots and keeps link targets as typed. Source: 1fb454c.
- Do not select holdout lines in the editor during an agent session: the IDE sends the selection to the agent. Source: this session, 2026-12-01, LH-03 at `evals/lessons/holdout.jsonl:3`.
- Carried over, not yet promoted: green eval suites are not proof a guard holds (ec21f43, 4a1ad44, fdca9d7); compare contents, not `git diff` (69d90b3); a failed git call never reads as "absent" (aa2b43f); no `--literal-pathspecs` with `:(icase)` (aa2b43f); pass `runLessons` an absolute check path (evals/run.mjs:206).

## What's next

1. CI is green on both OSes (see Test status). The maintainer merges pull request
   #1. `docs/LIMITATIONS.md`, "Not yet verified": a base ref resolved in CI, but
   which one is still not known.
2. Holdout case LH-03: the maintainer checked it; the shared 5-word phrase is the
   rule's own wording. The main session saw LH-03's contents through an editor
   selection, so it is no longer sealed from that session. Replacing it through
   `evals/proposed/` is optional.
3. Known issues: BUG-029 (the message names a junction's target), BUG-030 (raw
   `EACCES` from `readdirSync`, code-read only). Symlinked copies always count as
   changed; decide whether adopters who link `AGENTS.md` to `CLAUDE.md` need a fix.
4. Add P-evaluator-10 to `evals/proposed/`; relabel P-evaluator-02 and 05.
5. Specs 02 and 06: add `.lessons-register.json` to the guard's protected files and
   R6.2's CODEOWNERS list (needs approval).
6. `tests/eval-runner.test.mjs` leaks `%TEMP%\lessons-eval-*` folders (56 now).
7. Carried over: the first commit's use of the maintainer's first name, before the
   repo goes public; sprint 6 moves to `actions/checkout@v7` and `setup-node@v7`.
8. Sprint 2, the guard hook (`specs/02-guard-hook.md`).
