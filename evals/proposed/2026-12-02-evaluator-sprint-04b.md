# 2026-12-02 evaluator, sprint 04b round 2 — a dots-only part with a stream

Found while grading sprint 04b round 2 (BUG-088 in `harness/sprint-04b-eval.md`). The
fix in `9101bf7` cuts every Windows path part at its first colon, so `.:x` and `..:x`
become `.` and `..` before `..` is resolved. Win32 treats `.:x` as a name, which the
next `..` pops: on NTFS, Node's `writeFileSync` on `.claude\.:x\..\settings.json`
wrote `.claude\settings.json`. `decide` allows 01 and 02 at `65ff928` and gave the
expected answer before the fix (at `c59b664`). The CLI asks or denies today because
`hookDecision` runs `path.resolve` before `decide`.

- 01: `.:x` then `..` inside `.claude` (expect ask).
- 02: `..:$I30:$INDEX_ALLOCATION` then `..` inside `lessons/` on main (expect deny).
- 03: near miss, a plain `.` with no colon (expect allow; passes today).
