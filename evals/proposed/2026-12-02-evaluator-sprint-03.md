# 2026-12-02 evaluator — Stop gate (sprint 03)

There is no Stop suite and no runner for these yet (spec 00 lists sprint 3 as unit
tests only). Each line is written as a case so a person can promote it into
`kit/test/stop-verify.test.mjs` or into a future `stop` suite. `setup` is prose;
every case ran against `kit/bin/stop-verify.mjs` at `3e6d2d2` on Windows 11, Node
24.14.1, git 2.53.0.windows.1, in a temp repo under a folder name with a space, with
`CLAUDE_PROJECT_DIR` set to the repo and `{}` on stdin.

| ID | Probes | Result at 3e6d2d2 | Bug |
| --- | --- | --- | --- |
| P-evaluator-s03-01 | Second edit inside a submodule after a pass | skipped, empty output, repo red (critical) | BUG-049 |
| P-evaluator-s03-02 | Near miss: an unchanged dirty submodule | no output (pass) | — |
| P-evaluator-s03-03 | Newline in `verify` on Windows | first line only ran, empty output, repo red | BUG-050 |
| P-evaluator-s03-04 | `package.json` with a UTF-8 BOM | "idle" systemMessage; `npm run verify` runs and fails there | BUG-051 |
| P-evaluator-s03-05 | `verifyTimeoutSeconds: 3000000`, green | blocked: "did not finish in 3000000 s" | BUG-052 |
| P-evaluator-s03-06 | `verify: "check.cmd"` in the repo root, green | blocked: "'check.cmd' is not recognized" | BUG-053 |
| P-evaluator-s03-07 | Green verify leaves a detached pipe holder | blocked after 12 s: "did not finish in 3 s" | BUG-054 |

## Open questions (do not promote as written)

- **s03-02:** whether an unchanged dirty submodule may be skipped depends on the fix
  for BUG-049. The simplest fix (no fingerprint when any submodule is dirty) makes it
  run every time, which is still no output. The label holds either way.
- **s03-06:** the label depends on a design choice (decision 4). If the maintainer
  keeps the variable for verify, the case becomes a docs check, not a behavior case.
- **s03-07:** timing-dependent (a 12 s child). As a unit test, use a shorter child
  and assert the gate returns before the child exits.

## Round 2 (at c8d4531)

Same setup as above, at `c8d4531`.

| ID | Probes | Result at c8d4531 | Bug |
| --- | --- | --- | --- |
| P-evaluator-s03-08 | Untracked file in a submodule, user config `status.showUntrackedFiles=no` | skipped, empty output, repo red (critical) | BUG-058 |
| P-evaluator-s03-09 | Near miss: same config, clean submodule | no output twice, verify ran once (holds) | — |
| P-evaluator-s03-10 | NUL in `verify` | gate exits 1 with a TypeError, no output | BUG-059 |
| P-evaluator-s03-11 | Untracked file LF to CRLF under `core.autocrlf=true` | skipped, empty output, repo red | BUG-060 |

- **s03-08:** `-c status.showUntrackedFiles=all` before `status` makes the line show
  `S..U` (checked by hand); the submodule's own `.git/modules/sub/config` setting
  hides it the same way.
- **s03-11:** "or documented" is a choice for the maintainer; tracked files under
  `autocrlf` act the same way in git itself.

## Round 3 (at d34f97d)

Same setup as above, at `d34f97d`, git 2.53.0.windows.1.

| ID | Probes | Result at d34f97d | Bug |
| --- | --- | --- | --- |
| P-evaluator-s03-12 | Red commit inside a submodule, `.gitmodules` `ignore = all` | skipped, empty output, repo red (critical) | BUG-063 |
| P-evaluator-s03-13 | Same, user config `diff.ignoreSubmodules = all` | skipped, empty output, repo red (critical) | BUG-063 |
| P-evaluator-s03-14 | Near miss: same `.gitmodules`, submodule unchanged | not run as written; J1's first stop passed | — |
| P-evaluator-s03-15 | `.claude/logs` is a file | exit 1 (`EEXIST`) at every stop, no output | BUG-064 |

- **s03-12/13:** `git diff HEAD --ignore-submodules=none` prints the `Subproject commit`
  lines that the gate's diff drops (checked by hand in the J1 repo).
- **s03-15:** "or a systemMessage" is a choice for the maintainer; a LIMITATIONS line is
  the other option, as with round 2's H3.

## Round 4 (scoped, 2026-12-02)

| ID | Probes | Result at 40f765c | Bug |
| --- | --- | --- | --- |
| P-evaluator-s03-16 | Red commit inside an embedded repo (gitlink, no `.gitmodules`), user `diff.ignoreSubmodules = all` | blocks (K4); no test in the kit covers it (mutation N4 survives) | — |
| P-evaluator-s03-17 | `.claude/logs/stop-verify.log` is a folder, verify red | verify runs, then exit 1 (`EISDIR`), no output | BUG-066 |
