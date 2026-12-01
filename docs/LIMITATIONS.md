# Limitations

What the kit does not do, and what is not proven yet. Each part of the kit adds its
limits here as it is built; the full page (spec 07) comes with the docs sprint.

## By design

Lesson check (`kit/bin/check-lessons.mjs`):

- **It does not stop an edit; it fails the run.** The check runs inside your verify
  command, so the Stop gate and CI fail. Stopping the edit itself is the guard hook's
  job (layer 1).
- **A lesson committed straight to the base branch passes.** On `main` itself, the
  difference from the merge base is empty. Only the guard hook and branch protection
  (layers 1 and 3) stop a direct commit.
- **Local git state can still fool a local run.** If an agent moves the local base
  branch (`git branch -f main HEAD`), or a branch sets `baseBranch` to its own name,
  a committed edit passes on that machine. CI compares with
  `origin/$GITHUB_BASE_REF`, which the branch cannot move, so the pull request
  still fails.
- **`GITHUB_HEAD_REF` is trusted when it is set**, as spec 01 asks. A local run with
  `GITHUB_HEAD_REF=lesson/x` skips the branch rule.
- **Only lines that start with `- ` or `* ` are lessons.** A `+ ` bullet, a numbered
  item or a dash followed by a tab is not counted, so it skips the source rule and
  the 40-lesson cap.
- **The source rule checks form, not truth.** Links are not opened. An 8-digit date,
  or a word made only of the letters a–f such as `defaced`, passes as a commit hash.
- **Line endings do not count as a change.** A file that differs only in CRLF
  versus LF passes.
- **The root must be the repository's top folder.** Run in a subfolder, the check
  fails with one line. It finds the repository from that folder, as CI does, and
  ignores `GIT_DIR` and `GIT_WORK_TREE`. Paths in `.lessons-register.json` are
  relative to that folder: an absolute path, one that leads outside the repository,
  one that ends with a slash or one with a colon fails with one line.

## Real constraints

Lesson check:

- **It needs git history.** With no base branch, it fails (ADR 0003). A repo whose
  base branch is not `main` needs `baseBranch` in `.lessons-register.json`, and CI
  needs `fetch-depth: 0`. In a folder without git, it fails when a register exists.
- **The register must be UTF-8 text.** A register that is not valid UTF-8, or that
  holds a NUL byte (UTF-16, for example), fails with one line that says so. A
  register stored through a git filter or `working-tree-encoding` always counts as
  changed: the check compares the file on disk with the stored copy, byte for byte,
  apart from line endings.
- **A protected file that is a symbolic link always counts as changed.** git stores
  the link's target path; the check reads the file the link points to.
- **A configured path that names no file protects nothing.** A typo in
  `lessonsPath` or `copies` is not reported; the ok line shows `0 lessons` for a
  missing register.
- **Path case and short names.** On Windows, a configured path whose case differs
  from the file's name, or an 8.3 short name such as `TEAM-L~1.MD`, is reported.
  On Linux it names a different file, so the check finds no register and prints
  `0 lessons` in its ok line. A variant of a protected name
  (`Lessons/Team-Lessons.md` beside `lessons/team-lessons.md`, or `docs/équipe.md`
  beside `docs/Équipe.md`) fails once it is staged or committed. Names match by
  Unicode case and NFC form; a file system's own case table can differ from Unicode
  in rare letters, and those are not tested. While a variant is only an untracked
  file on a disk that tells case apart, the check does not see it.

## Not yet verified

- **Base refs in CI.** The GitHub docs do not say whether `origin/<base>` exists
  after `actions/checkout` with `fetch-depth: 0` on a pull request, or whether HEAD
  is detached on a push (`docs/research/github-actions-refs.md`, sections 4 and 5).
  The first pull request run of the lesson check will show it.
- **macOS.** No test or CI leg runs there. Path case should behave as on Windows,
  because the default macOS disk also ignores case; that is not tested.
