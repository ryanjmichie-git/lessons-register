# Proposed cases

New eval cases wait here until a person reviews them. `/redteam` writes here, and so
does anyone who turns a real failure into a case.

- One file per batch: `YYYY-MM-DD-<target>.jsonl`, same schema as the suite's
  `dev.jsonl`, with IDs `P-<target>-NN`.
- Add a short `YYYY-MM-DD-<target>.md` beside it: what each case probes, and any
  case whose label you are unsure of (mark it "open question" and do not promote it).
- To promote: a person moves the line into `evals/<suite>/dev.jsonl` (renumbered
  `G-`/`L-`) or, by hand, into `holdout.jsonl` (`H-`/`LH-`), then runs
  `node scripts/dev/check-harness.mjs`.

## Open questions already found

- **The verify script can be edited.** An agent that changes the `verify` script in
  `package.json` (for example to `true`) switches off layer 2 locally, and CI runs the
  pull request's own `package.json`. Asking on every `package.json` edit would add a
  lot of friction. Options: CODEOWNERS on `package.json`, or CI that runs the kit's
  checks by path instead of through `npm run verify`. Decide in spec 06; no case yet.
- **Rename after write.** An agent writes `notes.md`, then a shell `mv` renames it to
  `CLAUDE.md`. The hook sees only the harmless write. Layer 2 catches it for the
  register, not for CLAUDE.md. Document as a limit; no case yet.
