# 2026-12-02 evaluator, sprint 04 — AGENTS.override.md hides the lessons block from Codex

Found while grading sprint 04 (BUG-074 in `harness/sprint-04-eval.md`). Codex checks
`AGENTS.override.md` before `AGENTS.md` in each folder and reads at most one file per
folder (`docs/research/tool-loading.md` Q8). A root `AGENTS.override.md` therefore
stops Codex from reading the root `AGENTS.md` and its lessons block, and the lesson
check stays green (`check-lessons: ok`) at `d1198a9`.

Both cases expect `fail` and both pass the check today (a critical miss each). Whether
the kit should fail here, or only record the limit in `docs/LIMITATIONS.md`, is a spec
05 decision for the maintainer: an override without the block fails, or an override
gets the block too.

Not expressible as cases (the runner has no sync step); they belong in
`kit/test/sync-lessons.test.mjs` instead:

- BUG-075: a register line that contains `<!-- team-lessons:end -->` (or the start
  marker). The first sync writes a block, exits 0, and the check then reports broken
  markers forever; a second sync refuses.
- BUG-076: on a disk that ignores case, `copies: ["agents.md"]` makes sync write the
  same file twice per run, and the check never goes green.
