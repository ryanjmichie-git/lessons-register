# Handoff

Date: 2026-12-01. Session: sprint 01, the lesson check (`/sprint 01` from step 2), in
Claude Code on Windows 11 with Node 24.14.1 and git 2.53.0. Branch
`feature/01-lesson-check`, 21 commits on `main`, nothing pushed.

## Built

- `a8d5708` feat: `kit/bin/check-lessons.mjs`: config, source rule, 40-lesson cap (R1.1–R1.4).
- `184c591` feat: the `lesson/*` branch rule; no base found fails closed (R1.5–R1.7).
- `a9ed48c` test: `tests/kit-rules.test.mjs` (AC-00.1, AC-00.2); `kit/README.md` no longer names dev folders.
- `d61c061` docs: ADR 0003, fail closed with no base.
- `fd225ee` chore: `npm run verify` runs the check on this repo (R1.8).
- `ec21f43` eval: evaluator round 1, FAIL (BUG-001 to 007).
- `cd23e0a` docs: spec 01 R1.5 puts `.lessons-register.json` under the branch rule (approved).
- `69d90b3` fix: compare contents instead of `git diff`; cover the config; path case; no-commit and no-git messages.
- `2868040` docs: ADR 0003 amended; `docs/LIMITATIONS.md` started.
- `61f71c6` eval: note on two proposed labels the config decision changed.
- `4a1ad44` eval: evaluator round 2, FAIL (BUG-008 to 013).
- `aa2b43f` fix: case variants git holds; git errors never read as "absent"; lone CR ends a line; missing root.
- `4afc584` docs: limits and ADR match round 2.
- `fdca9d7` eval: evaluator round 3, FAIL (BUG-014 to 016).
- `66028a6` fix: name variants matched in Node (Unicode case, NFC); config paths normalized; orphan branch.
- `5a3d8a8` docs: limits and ADR match round 3.
- `f2ce401` eval: evaluator round 4, PASS.
- `bbe8689` test: code-simplifier reused one helper; the check itself unchanged.
- `f6cce75` eval: `lessons` joins `evals/gate.json` (approved).
- `26e96b0` docs: spec 01 R1.3, a line ends at LF, CR or CRLF (approved).
- This commit: ADR 0003 no longer overclaims (BUG-019); this handoff.

## Test status

```
npm run verify
> node scripts/dev/check-harness.mjs && node kit/bin/check-lessons.mjs && node --test && node evals/run.mjs --gate
check-harness: ok (40 acceptance criteria, agents, commands, specs and eval files)
check-lessons: ok (lessons/team-lessons.md, 2 lessons)
ℹ tests 75
ℹ pass 75
ℹ fail 0
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17

npm run evals
guard: target not built yet (c:\Users\User\Desktop\lessons-register\kit\bin\guard-instructions.mjs)
lessons/dev: 17/17 pass | critical 0 | soft 0 | friction 0 | errors 0
score lessons/dev critical=0 soft=0 friction=0 errors=0 pass=17/17
exit=3
```

Holdout, run by the evaluator with `--quiet` (`harness/sprint-01-eval.md`, round 4):
`lessons/holdout: 7/7 pass | critical 0`. CI has not run: nothing is pushed.

## Decisions

- The config is under the branch rule (spec 01 R1.5, `cd23e0a`). Reason: a branch
  could edit `lessonsPath` or `copies` in the same change and turn the rule off.
  Cost: config edits need a `lesson/*` branch.
- No base, no commit, no git or a git error: fail closed
  ([ADR 0003](docs/decisions/0003-lesson-check-no-base.md)). Reason: in a shallow CI
  checkout, failing open would switch the rule off silently.
- The check compares the merge-base copy with HEAD, the index and the file on disk,
  ignoring line endings, and runs git with `--no-replace-objects`. Reason: ignore
  rules, index flags, textconv drivers and replace refs each hid an edit from
  `git diff`.
- Name variants of protected files are found by listing what git holds and matching
  in Node by Unicode case and NFC. Reason: git's `icase` folds A–Z only; the evaluator
  found 0 misses over all BMP collisions on NTFS.
- A line ends at LF, CR or CRLF (spec 01 R1.3, `26e96b0`). Reason: CommonMark; a lone
  CR hid lessons from the source rule and the cap.
- Source rule details: a `path:line` needs a `.` or `/` in the path (`10:30` is not a
  source); a hash is 7–40 hex; indented bullets are lessons. Bare words such as
  "dev harness" are allowed in `kit/` (AC-00.1 matches folder paths).
- A third fix round, as a one-time exception to `/sprint`'s two. Reason: one narrow
  Critical with a small, known fix.
- The kit root must be the repo's top folder (BUG-017). Decided, not built yet.
- Still standing from the kickoff session, for later sprints: sprint 2 ships
  permission ask rules beside the hook, lists Claude Code's memory notes as a limit,
  and covers both shell tools; an install or docs sprint raises "check your own
  setup" for adopters (not decided).

## Artifacts

- `kit/bin/check-lessons.mjs`, `kit/test/check-lessons.test.mjs`, `tests/kit-rules.test.mjs`.
- `docs/decisions/0003-lesson-check-no-base.md`, `docs/LIMITATIONS.md` (lesson check only; spec 07 finishes it).
- `harness/sprint-01-eval.md` (round 4). Rounds 1–3: `git show ec21f43:harness/sprint-01-eval.md`, `4a1ad44`, `fdca9d7`.
- `evals/proposed/2026-12-01-evaluator.jsonl` and `.md`: P-evaluator-01 to 09. P-02 (local only) and P-05 (config rule) need relabelling before a person promotes them.

## Proposed lessons

- Do not treat a green eval suite as proof that a guard holds; an adversarial evaluator found a real bypass in three rounds while dev and holdout stayed at 100%. Source: ec21f43, 4a1ad44, fdca9d7.
- Compare file contents, not `git diff`, in a check that must see every change; ignore rules, index flags, textconv and replace refs hide edits from git. Source: 69d90b3.
- Never let a failed git call read as "file absent" in a guard. Source: aa2b43f.
- Do not pass git's global `--literal-pathspecs` with `:(icase)` magic; the flag turns the magic off without an error. Source: aa2b43f.
- Pass `runLessons` an absolute path to the check; it spawns the check from inside the scenario repo. Source: evals/run.mjs:206.

## What's next

1. Fix on this branch, tests first, then one fresh evaluator:
   - BUG-017: fail with a clear message when the root is not the repo's top folder (decided).
   - BUG-018: an absolute or trailing-slash `lessonsPath`.
   - BUG-019: an orphan branch with no commit where no base resolves.
   - BUG-020: a UTF-16 register on `lesson/*` skips the source rule and the cap.
2. Push `feature/01-lesson-check` and open the pull request, once the maintainer says
   yes. CI must be green on windows-latest and ubuntu-latest; it also shows whether
   `origin/<base>` exists after checkout (`docs/LIMITATIONS.md`, "Not yet verified").
3. Specs 02 and 06: add `.lessons-register.json` to the guard's protected files and
   to R6.2's CODEOWNERS list (follows from `cd23e0a`; needs approval).
4. `tests/eval-runner.test.mjs` leaves a `%TEMP%\lessons-eval-*` folder on every
   verify run (34 there now).
5. Carried over: decide whether the first commit's use of the maintainer's first
   name matters before the repo goes public; sprint 6 moves the workflow to
   `actions/checkout@v7` and `actions/setup-node@v7`.
6. Sprint 2, the guard hook, in the order in `specs/00-product.md`.
