# Cursor and Grok Build: identity

Read on 2026-12-02. Pages were read through a page-fetch tool that returns processed
text, so quotes are the wording as returned, not checked against raw HTML. The tool
does not report final URLs after a followed redirect; where a final URL is unknown it
says so. Facts only.
Changed since: `docs/research/cursor-codex-hooks.md` (same date) says no Cursor-owned
page was read in full and calls the docs.grok.com relationship unknown. This file
finds Cursor-owned pages (cursor.com/changelog, /download, /blog) that were readable and
state the relationship. That caveat is now answerable; see sections 2 and 4.

## 1. Do cursor.com URLs redirect to docs.grok.com?

| URL | Result 2026-12-02 |
| --- | --- |
| https://cursor.com/docs | 308 Permanent Redirect to https://docs.grok.com/build |
| https://cursor.com/docs/context/rules | 308 Permanent Redirect to https://docs.grok.com/build/agents-window/rules |
| https://cursor.com/changelog | Served a Cursor-hosted changelog page, no redirect reported. Latest entries: Nov 6, 2026 "Voice Chat with Agents"; Nov 5 "Build Live Apps in Cursor". No version numbers. |
| https://cursor.com/download | Served a page titled for the Cursor desktop app, no redirect reported |

Quote (redirect header, as reported by the fetch tool): "Status: 308 Permanent Redirect".
So docs redirect; changelog and download are still served on cursor.com.

## 2. Official page saying what the change means

Found. Three first-party pages:

- grok.com news post, dated 30 Nov 2026, https://grok.com/news/cursor-is-now-grok-build
  (read via the fetch tool; wording below is its summary of the page):
  > "Cursor becomes the Grok Build desktop app, with improved performance and new features"
  > "In August, SpaceX completed its acquisition of Cursor."
  > "The core app experience is unchanged: the IDE, your agent sessions, and third-party models"
  The post says naming takes effect "Today" (30 Nov 2026). From 7 Dec 2026 the `@Cursor`
  mention in Slack, GitHub, Linear and Jira becomes `@Build`. It says "Command-line and API
  automations calling `agent` will keep working as written." The Grok Build TUI becomes a
  companion terminal product that includes Cursor's agent harness.
- Cursor blog, 14 Aug 2026, https://cursor.com/en-US/blog/joining-spacex:
  > "Cursor has officially been acquired by SpaceX."
  It says this completes the process begun in April. Footer lists Anysphere, Inc. The
  fetched page carries the banner "Cursor is now Grok Build" and does not explain the rename.
- Banner "Cursor is now Grok Build" (linking to grok.com/product/build) also appears on
  cursor.com/changelog, cursor.com/download and grok.com/product/build.

Answer to the options: acquisition (completed Aug 2026) followed by a rename of the Cursor
desktop app to Grok Build (announced 30 Nov 2026). Not two products merely sharing docs.

Earlier state, secondary and possibly stale: a Cursor forum thread titled "Will Cursor
discontinue Agent CLI after Grok Build acquisition?"
(https://forum.cursor.com/t/will-cursor-discontinue-agent-cli-after-grok-build-acquisition/171257)
was returned by search; per the search summary it said Grok Build and Cursor CLI were
separate products then. Not opened.

## 3. Is the editor still distributed as Cursor?

Mixed. https://cursor.com/download (fetched):
> "The Cursor desktop app is available for macOS, Windows, and Linux."
Latest version shown: 3.32, labelled "Latest". No release date on the page.
Same page banner: "Cursor is now Grok Build". docs.grok.com/build says
> "The Agents Window is the Grok Build desktop app, a coding agent for building ambitious software."
Per the 30 Nov post, the desktop app is renamed Grok Build. Whether the installer, window
title or binary name has changed: Not found.

## 4. Does a docs.grok.com page say Grok Build is formerly Cursor, or read Cursor files?

- https://docs.grok.com/build: does not say Grok Build was Cursor. Cursor appears only in
  link paths (cursor.com/changelog, cursor.com/downloads, `/build/agents-window/customize-cursor`).
- https://docs.grok.com/build/agents-window/rules (title "Rules"):
  > "Project Rules — Stored in .cursor/rules, version-controlled and scoped to your codebase."
  > "Project rules must use the `.mdc` extension."
  > "Grok Build supports AGENTS.md in the project root and subdirectories."
  (Re-read by the main session in a second fetch, 2026-12-02; this wording replaces a paraphrase.)
  `.cursorrules` does not appear on that page.
- The grok.com post (section 2) does not mention `.cursor` folders; it mentions importing
  settings and resuming sessions from Claude Code and Codex.
- No statement found that `.cursor/` is read "for compatibility"; the docs describe it as
  the app's own rules location.

## 5. Secondary reporting (labelled secondary)

- Engadget, 9 Jul 2026, https://engadget.com/2211260/spacex-ai-grok-4-5-cursor:
  Cursor and SpaceXAI trained Grok 4.5; the April partnership could lead to "$10 billion
  investment" or a $60 billion acquisition; Grok Build there is a "terminal-based coding
  agent". No rename mentioned. Superseded by the Aug acquisition.
- Engadget, "SpaceX has officially acquired AI coding startup Cursor", surfaced in search
  (https://www.engadget.com/2237655/spacex-officially-acquired-ai-coding-startup-cursor/);
  not opened. Consistent with the Cursor blog post.
- teslanorth.com, 21 Nov 2026 (not opened): per search summary, a Cursor CLI build pulled a
  Grok Build 2.0 prerelease; no rebrand announced at that date. Preceded the 30 Nov post.
