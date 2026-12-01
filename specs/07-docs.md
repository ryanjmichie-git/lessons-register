# 07 — Docs and release

The reader thinks about strategy more than code. They will ask: what does this
protect, what doesn't it, and how long does setup take?

## Requirements

- **R7.1** Root `README.md` (replaces the scaffold README): what the kit is in two
  sentences; 5-minute setup for (a) a repo and (b) a user profile with no git, with
  Windows commands first; how propose → approve works; the three layers; a link to
  the original demo repo as the evidence; the limits; and a short "How this was
  built" section that points to `specs/`, `evals/` and `docs/hillclimb-log.md`.
- **R7.2** `docs/GUARDING-INSTRUCTION-FILES.md`, under about 600 words: the problem,
  the three layers plus recovery, a table of which layer covers which tool (Claude
  Code local, Claude Code in the cloud, Cursor local, Cursor background agents,
  Codex, GitHub), and the honest gaps. It answers plainly when to use a hook, when a
  permission rule, and when an instruction.
- **R7.3** `docs/LIMITATIONS.md` in three parts: by design, real constraints, not
  yet verified. It includes: the original bake-off ran each setup once; the register
  has no run data yet; a paired-replay test (about 90 runs, estimated $290) is the
  proposed next step and has not been run; the shell-write gap; what "ask" does in
  each permission mode; which cloud agents skip local hooks.
- **R7.4** For the recovery layer, say "git, or a local file-history tool". Whether
  to name a specific tool is the maintainer's call; ask.
- **R7.5** No names of private people or of the person this was built for.
- **R7.6** A one-line README pointer from cursor-agent-swarm to this repo, on a
  `docs/` branch there. Nothing else in that repo. Ask before you touch it.

## Acceptance criteria

- **AC-07.1** The `docs-reviewer` subagent returns PASS on R7.1–R7.5 against
  `evals/criteria.md` (Docs honesty and Usability).
- **AC-07.2** Every command in the README's setup sections is run by a test or is in
  the manual check list.
- **AC-07.3** `docs/GUARDING-INSTRUCTION-FILES.md` is under 650 words.
- **AC-07.4** Every claim about a tool's behavior links to a cited note in
  `docs/research/`.
