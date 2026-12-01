# 03 — Stop gate (`kit/bin/stop-verify.mjs`)

Layer 2's trigger. A Claude Code Stop hook: the turn cannot end while the verify
command fails. Without it, layer 2 runs only when someone types the command.

This repo already runs a dev version, `scripts/dev/stop-gate.mjs`. The kit version
may start from it but reads the adopter's config instead of `.claude/verify`.

## Requirements

- **R3.1** Command: `verify` from `.lessons-register.json`, else `npm run verify`.
  Timeout from config (`verifyTimeoutSeconds`), default 300.
- **R3.2** On failure, print `{"decision":"block","reason":…}` with the tail of the
  output (at most 4,000 characters) and a line that says not to weaken the check.
- **R3.3** Skip the run when HEAD and the working tree are unchanged since the last
  pass (state in a gitignored folder), so a question-only turn stays fast.
- **R3.4** After 3 identical failures in a row, let the turn end with a
  `systemMessage` that says the repo is red. Read `stop_hook_active`; never loop.
- **R3.5** Log one line per run. Run the command through the platform shell so
  `npm` works on Windows.
- **R3.6** Template registration in `kit/templates/claude/settings.json`, exec form.

## Acceptance criteria

- **AC-03.1** `kit/test/stop-verify.test.mjs` covers pass, block with output, three
  identical failures, skip when unchanged, missing config, and a timeout.
- **AC-03.2** The docs say how to avoid running verify twice when a user-level Stop
  hook already does it.
- **AC-03.3** After AC-03.1 passes, this repo may switch its Stop hook to the kit
  version (a person decides; record it in HANDOFF.md).
