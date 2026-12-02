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
