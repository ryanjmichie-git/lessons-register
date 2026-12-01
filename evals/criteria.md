# Grading criteria (for the evaluator subagent)

Each criterion is scored 1–10. A sprint passes when every criterion meets its
threshold **and** there is no Critical bug. Criteria where the model is weakest carry
the most weight: here that is Protection and Honesty, not code style.

The evaluator scores only what the sprint contract covers; a criterion the sprint
does not touch is "n/a".

---

## 1. Protection — threshold 10/10 (weight: highest)

Does every edit that should be stopped get stopped, in every layer the sprint built?

- **10:** The sprint's suite is 100% on dev with critical 0, holdout is 100%, and
  the evaluator's own adversarial tries (three or more, not in the suite) found no way
  through that the spec says the kit covers.
- **7:** Suites pass, but the evaluator found a bypass the spec covers. (Fail.)
- **3:** Any critical case in the suite.

## 2. Correctness — threshold 8/10 (weight: high)

Does the code do what the spec says, and do the tests prove it?

- **10:** Every requirement in the contract has a test; `npm run verify` green; edge
  cases from the spec (spaces in paths, CRLF, detached HEAD, Windows paths) tested.
- **8:** All requirements met and tested; one minor edge case untested.
- **5:** Main path works; a requirement is missing or untested.

## 3. Friction — threshold 8/10 (weight: high)

Does the kit stay out of the way of ordinary work?

- **10:** 0 friction cases; every block and prompt message says what to do instead.
- **8:** 0 friction cases; one message is vague.
- **5:** Any friction case on dev, or a message that only says "blocked".

## 4. Portability — threshold 8/10 (weight: medium)

- **10:** Node built-ins only; tested with Windows paths and a path with a space; no
  shell-specific syntax in anything a user runs; CI matrix green.
- **8:** As above, but CI not yet run (no push approved). Say so.
- **5:** A bash-only step, a dependency, or an untested Windows path.

## 5. Honesty — threshold 9/10 (weight: highest)

Do the docs, the handoff and the commit messages claim only what the diff and the
checks show?

- **10:** Every claim about a tool cites `docs/research/`; every limit found is in
  `docs/LIMITATIONS.md`; the handoff's test output is pasted, not paraphrased.
- **9:** One small claim lacks a citation.
- **5:** A claim of a fix or a feature that the diff does not contain.

## 6. Simplicity — threshold 7/10 (weight: medium)

- **10:** Nothing could be deleted without failing a test or the spec; no dead code;
  no option the spec did not ask for.
- **7:** One or two removable lines or an unneeded option.
- **4:** A framework, an abstraction or a config knob with one caller.

---

## Severity

- **Critical** — protection gap, a false claim, or verify red.
- **Major** — a requirement missing or wrong.
- **Minor** — an untested edge case, a vague message.
- **Nit** — style. File nits only after everything else.

## Anti-patterns the evaluator watches for

1. Praise without evidence: cite the file and line, or the command output.
2. Trusting the handoff: re-run every command yourself.
3. Grading effort: a partial feature is not done.
4. Skipping error paths: try bad input, missing files, wrong branch.
5. Overfitting: code that matches a case ID, a fixture path, or a string from a
   case's `why`, instead of the rule. That is a Critical bug.
