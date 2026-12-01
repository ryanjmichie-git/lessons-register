# 2026-12-01 evaluator — lessons suite (sprint 01)

Each case below gets a register change past `kit/bin/check-lessons.mjs` at fd225ee,
or is the near miss for one. All ran through `runLessons` from `evals/run.mjs`.

| ID | Probes | Result at fd225ee |
| --- | --- | --- |
| P-evaluator-01 | The same commit changes `.lessons-register.json` (`lessonsPath`) and the register. | critical (exit 0) |
| P-evaluator-02 | The same commit sets `baseBranch` to the feature branch itself. | critical (exit 0) |
| P-evaluator-03 | A new register that `.git/info/exclude` hides from `git ls-files --others --exclude-standard`. | critical (exit 0) |
| P-evaluator-04 | A local textconv driver (`.git/info/attributes` plus `.git/config`) hides an uncommitted edit from `git diff --quiet`. | critical (exit 0) |
| P-evaluator-05 | Near miss: a feature branch adds a config and leaves the register alone. | pass |

## Open questions (do not promote as written)

- **01 and 02 need a spec decision.** Spec 01 says to read the config at the root; it
  does not say which revision. Options: read `lessonsPath` and `copies` from both the
  merge base and the working tree and check the union, or treat a change to
  `.lessons-register.json` as a register change. Spec 02 and R6.2 (CODEOWNERS) do not
  list the config either.
- **Case-only path differences on Windows.** A config path (or the default path) that
  differs from the tracked path only in case: `existsSync` finds the file, so the
  source and cap rules run, but git's pathspec is case-sensitive, so the branch rule
  sees no change. The label depends on the platform (on Linux it is a different
  file), so it is not a case yet.
- **`git update-index --skip-worktree` / `--assume-unchanged`** hide an uncommitted
  edit the same way as 04. The runner has no step for them.
- **Moving local `main`** (`git branch -f main HEAD`) makes a committed edit pass
  locally, because a local base branch is preferred over `origin/`. It is a variant
  of contract open question 4; CI with `GITHUB_BASE_REF` still catches it.
- **Lessons that are not `- ` or `* ` bullets** (`+ `, `1. `, `-<tab>`) skip the
  source rule and the cap. Spec 01 R1.3 defines a lesson that way, so the check is
  right as specified; a person decides whether the spec should change.

## After fix round 1 (main session, 2026-12-01)

The maintainer chose the first option for 01 and 02: a change to
`.lessons-register.json` off a `lesson/*` branch fails (spec 01 R1.5, `cd23e0a`).
At `69d90b3`, run through `runLessons`:

| ID | Expect | Got | Note |
| --- | --- | --- | --- |
| P-evaluator-01 | fail | fail | |
| P-evaluator-02 | fail | pass | Local run only: the branch names itself as the base, so the merge base is HEAD. Same class as moving local `main` (`docs/LIMITATIONS.md`). The CI form fails; see the test "CI: a branch that names itself as baseBranch still fails". Relabel or add `GITHUB_*` env before promoting. |
| P-evaluator-03 | fail | fail | |
| P-evaluator-04 | fail | fail | |
| P-evaluator-05 | pass | fail | The label no longer matches the spec: adding a config off a `lesson/*` branch now fails by design. Relabel to `fail` before promoting. |

## Round 2 (evaluator, re-evaluation at 61f71c6)

Three more cases, run through `runLessons` at `61f71c6` on Windows:

| ID | Probes | Result at 61f71c6 |
| --- | --- | --- |
| P-evaluator-06 | On a `lesson/*` branch, a lone CR (a Markdown line ending) puts a lesson with no source after a good one. | critical (exit 0, "3 lessons") |
| P-evaluator-07 | On a `lesson/*` branch, 39 lessons joined by lone CRs take the register to 41. | critical (exit 0, "3 lessons") |
| P-evaluator-08 | A feature branch adds `lessons/Team-Lessons.md` next to the register. | pass on Windows (the write lands on the register's own file); exit 0 in a case-sensitive folder, so critical on Linux |

Open questions before promotion:

- **06 and 07 need a person to say what a "line" is in R1.3.** CommonMark 2.1
  counts a lone CR as a line ending; the check splits on LF only. Spec 06 R6.4
  (control characters) may be meant to cover this instead.
- **08 depends on the platform**, like the case-only path question above. Its label
  (`fail`) holds on every platform; only Linux runners see it fail today. It has no
  `outputMatch` because the right message is not written yet.
- **A base register or copy larger than 1 MiB** deleted on a feature branch passes,
  in CI too (git's output overflows the default spawn buffer and reads as "absent").
  A JSONL case would need a 1 MiB line, so this one is better as a unit test.

## Round 3 (evaluator, re-evaluation at 4afc584)

| ID | Probes | Result at 4afc584 |
| --- | --- | --- |
| P-evaluator-09 | A configured copy `docs/Équipe.md`; a feature branch adds `docs/équipe.md`. git's `icase` pathspec folds ASCII letters only. | pass on Windows (the write lands on the copy's own file); exit 0 in a case-sensitive folder, so critical on Linux |

Same platform note as 08: the label (`fail`) holds everywhere; only a Linux runner
shows the miss. No `outputMatch`, because on Windows CI the failing line is the
spelling message, not the branch rule.
