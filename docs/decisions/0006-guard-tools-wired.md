# 0006 — The guard is wired into Claude Code only

Date: 2026-12-02. Status: accepted.

## Context

Spec 02 R2.8: wire the guard into Cursor and Codex only where a documented event fires
before a file edit; otherwise say which layers cover that tool. From
`docs/research/cursor-codex-hooks.md`:

- **Cursor.** Its docs URLs now redirect to docs.grok.com ("Grok Build"). The closest
  event is `preToolUse`, where "ask" is "accepted by the schema but not enforced". The
  file-path field in its input is not documented. `afterFileEdit` runs after the edit
  and cannot block it.
- **Codex.** `PreToolUse` fires for `apply_patch` (matcher `apply_patch`, `Edit` or
  `Write`). The input has no file-path field: the patch text is in
  `tool_input.command`. `permissionDecision: "ask"` is not supported: Codex marks the
  hook failed and the edit goes ahead. Errors and timeouts also let the edit go ahead.

## Decision

In v1 the kit wires the guard into Claude Code only. For Cursor and Codex:

- The register, its copies and the config are covered by layer 3 (CI and CODEOWNERS),
  and by layer 2 wherever the verify command runs before a turn ends.
- Instruction files edited by Cursor or Codex have no layer-1 cover. `docs/LIMITATIONS.md`
  says so.

## Why

Most rows of the decision table answer "ask", and both tools would let an "ask" edit go
through. Wiring the guard there would look like protection that is not there. Cursor
also documents no file path, and its docs now describe Grok Build, which v1 does not
support.

## Alternatives considered

- Wire both and turn "ask" into "deny": every instruction-file edit would be blocked,
  and the person would have to make it by hand. Possible later, if adopters want it.
- A Codex adapter that reads file paths from the patch text and denies only the
  register rows: possible later. It needs patch parsing, and Codex runs project hooks
  only after a person reviews them.
- Wire Cursor's `preToolUse` anyway: no documented file-path field to match on.

## How we know

`docs/research/cursor-codex-hooks.md` §1, §4 (read 2026-12-02; the main session checked
the "ask" lines against the live pages). Re-check when either tool's hook docs change.
