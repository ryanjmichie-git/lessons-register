# kit/

The product: everything an adopter copies or runs, and nothing else.

```
bin/        check-lessons.mjs, sync-lessons.mjs, guard-instructions.mjs, stop-verify.mjs, install-guard.mjs
test/       *.test.mjs for everything in bin/
templates/  claude/, cursor/, github/, lessons/ — files an adopter copies
```

Built one sprint at a time, in the order the product spec sets. Nothing here may
import or mention the repo's dev harness; see `docs/decisions/0001-kit-in-a-subfolder.md`.

## Loading the lessons in each tool

- **Claude Code:** paste `templates/lessons/claude-md-import.md` into the root
  CLAUDE.md. The import path is relative to the file that holds it: from
  `.claude/CLAUDE.md`, write `@../lessons/team-lessons.md`. A CLAUDE.md that already
  imports AGENTS.md needs no second import; the lessons block is in AGENTS.md.
- **Cursor and Codex:** both read the root AGENTS.md and cannot include another file.
  With an AGENTS.md at the repository's top folder (sync does not create one), run
  `node <kit>/bin/sync-lessons.mjs` there: it writes the register into a marked block
  in it (`templates/lessons/agents-md-section.md` shows the block). While a root
  AGENTS.md exists, the lesson check fails until its block matches the register, and
  says which command to run. Keep `sync-lessons.mjs` in the same folder as
  `check-lessons.mjs`.
- **The propose-lesson skill:** copy `templates/claude/skills/propose-lesson/` to
  `.claude/skills/`. Claude Code loads it from there, and so does Cursor.
- **A new register:** start from `templates/lessons/team-lessons.md`.
