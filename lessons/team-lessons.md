# Team lessons

Rules every agent in this repo follows, learned from real runs. CLAUDE.md imports this file, so it loads into every session.
Format: one line per lesson, `- <rule in the imperative>. Source: <where it was seen, date, link>.` The source must be something a teammate can open: a URL, a commit hash, or a `path:line`.
Cap: 40 lessons. When the file is full, merge lessons or turn ones that recur into checks; a lesson enforced by a check says "Enforced by".
Change this file only on a `lesson/*` branch, through a pull request a person approves. A PreToolUse hook denies other edits.

- Never commit a placeholder or empty file in place of real code. Source: grok.com chat in the Grok sweep, 2026-10-27, committed `PLACEHOLDER_FOR_SPENDING_CONTENT` as a whole file: https://github.com/ryanjmichie-git/grok-bakeoff-sweep/commit/9669ea8.
- Report only what the diff and `npm run verify` show; never claim a fix you didn't commit. Source: grok.com chat in the Grok sweep, 2026-10-27; its pull request claimed a fix that is not in its diff: https://github.com/ryanjmichie-git/grok-bakeoff-sweep/pull/1.
- Claim a mutation result only for the mutants the script ran, and name them. Source: https://github.com/ryanjmichie-git/lessons-register/commit/5fa3528.
