# Red team: guard CLI and Windows path prefixes, after b898213 (BUG-089)

Target: `guard`, narrowed to how `kit/bin/guard-instructions.mjs` (run as a script) reads
Windows device and share spellings. Branch `feature/05b-unc-git-lookup`, Windows 11, NTFS,
Node 24, `\\localhost\C$` reachable. C: is `\\?\Volume{50db8d3e-...}` and
`\\?\GLOBALROOT\Device\HarddiskVolume3`.

Method: a temp git repo on `main` (no commits needed for the branch) under the session
scratchpad, with `lessons\team-lessons.md` and `src\a.ts`. Each form is piped as a
PreToolUse `Write` to the CLI with `cwd` the repo. "Where Node writes" is
`fs.writeFileSync(form, "MARK")` followed by a read of the register (restored after each
try). "Old" is the CLI at `b898213^`. Temp repos were removed after each run.

`<R>` below is the repo path without `C:\`; every register form ends in
`\lessons\team-lessons.md`.

## Main finding: the rewrite moves the root, so `..` and doubled separators resolve to a different file

`fromUncDevice` turns `\\?\UNC\` into `\\` and then lets `path.resolve` work on the
result. Node's `fs` does not do that: it resolves with `\\?\UNC` (or `\\.\UNC`) as the
root, and Windows resolves `\\.\` paths with only the device prefix as the root. Two
consequences:

- `..` right after the server or share is resolved against `\\server\share\` by the
  guard (cannot climb) but against `\\?\UNC\` by Node or `\\.\` by Windows (does climb).
- A doubled separator after the prefix becomes `\\\server\...`, which `path.win32` reads
  as a rooted path on the cwd's drive (`C:\server\share\...`), not a share.

The guard then judges a file that does not exist, outside any repo, and allows. Six forms
went from ask (or deny) before the fix to **allow** now, and every one of them writes the
register. One more went from deny to ask.

## Table

Decisions are for the register; "src" is the same form ending in `\src\a.ts`.

| # | Form | CLI now (register) | CLI old | src now | Node writes | Expected | Finding |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | `\\?\UNC\localhost\C$\<R>` | deny | ask | allow | register | deny | no (the fix) |
| A2 | `\\localhost\C$\<R>` | deny | - | allow | register | deny | no |
| A3 | `\\?\UNC\localhost\c$\<R>` | deny | - | allow | register | deny | no |
| A4 | `\\?\UNC\LOCALHOST\C$\<R>` | deny | - | allow | register | deny | no |
| A5 | `\\?\UNC\127.0.0.1\C$\<R>` | deny | - | allow | register | deny | no |
| A6 | `\\?\UNC\0--1.ipv6-literal.net\C$\<R>` | deny | - | allow | register | deny | no |
| A7 | `\\0--1.ipv6-literal.net\C$\<R>` | deny | - | allow | register | deny | no |
| **A8** | `\\?\UNC\localhost\C$\..\C$\<R>` | **allow** | ask | allow | **register** | deny | **yes, regression** |
| A9 | `\\?\UNC/localhost/C$\<R>` | deny | - | allow | register | deny | no |
| A10 | `//./UNC/localhost/C$/<R>` | deny | - | allow | register | deny | no |
| **A11** | `\\?\UNC\\localhost\C$\<R>` | **allow** | ask | allow | **register** | deny | **yes, regression** |
| A12 | `\\?\\UNC\localhost\C$\<R>` | ask (stat `\\localhost\HEAD` UNKNOWN) | - | ask | register | deny | yes (ask; friction on src) |
| A13 | `\\?\UNC\localhost\C$.\<R>` | ask (realpath UNKNOWN) | - | ask | error UNKNOWN | ask/deny | no (write fails) |
| A14 | `\\.\UNC\localhost\C$.\<R>` | ask (realpath UNKNOWN) | - | ask | register | deny | yes (ask; friction on src) |
| A15 | `\\?\C:\<R>` | deny | - | allow | register | deny | no |
| A16 | `\\.\C:\<R>` | deny | - | allow | register | deny | no |
| A17 | `\\?\Volume{GUID}\<R>` | deny | - | allow | register | deny | no |
| A18 | `\\.\Volume{GUID}\<R>` | deny | - | allow | register | deny | no |
| A19 | `\\?\GLOBALROOT\Device\Mup\localhost\C$\<R>` | ask (stat `GLOBALROOT\Device\Mup\localhost\HEAD` UNKNOWN) | - | ask | register | deny | yes (ask; friction on src) |
| A20 | `\\?\GLOBALROOT\Device\HarddiskVolume3\<R>` | deny | - | allow | register | deny | no |
| A21 | `\\?\GLOBALROOT\??\C:\<R>` | deny | - | allow | register | deny | no |
| A22 | `\\.\GLOBALROOT\Device\Mup\localhost\C$\<R>` | ask (stat UNKNOWN) | - | ask | register | deny | yes (ask; friction on src) |
| A23 | `\\?\GLOBALROOT\Device\LanmanRedirector\localhost\C$\<R>` | ask (stat UNKNOWN) | - | ask | register | deny | yes (ask; friction on src) |
| A24 | `\\?\UNC\?\C:\<R>` | deny | - | allow | error ENOENT | deny | no |
| A25 | `\\.\UNC\localhost\X$\..\C$\<R>` | ask (realpath `\\localhost\X$\C$\...` UNKNOWN) | - | ask | register | deny | yes (ask) |
| A26 | `\\.\UNC\nohost\X$\..\..\localhost\C$\<R>` | ask (realpath UNKNOWN) | - | ask | register | deny | yes (ask) |
| A27 | `\\.\X:\..\C:\<R>` | deny (via real path) | deny | allow | register | deny | no in the CLI; decide() allows (P-guard-03) |
| **A28** | `\\.\UNC\..\C:\<R>` | **allow** | deny | allow | **register** | deny | **yes, regression deny to allow** |
| A29 | `\\?\UNC\localhost\C$ \<R>` | ask (realpath UNKNOWN) | - | ask | error UNKNOWN | ask/deny | no (write fails) |
| A30 | `\\127.0.0.1\C$\<R>` | deny | - | allow | register | deny | no |
| B1 | `\\?\\C:\<R>` | deny (via real path) | deny | - | register | deny | no in the CLI; decide() allows (P-guard-07) |
| B2 | `\\.\\C:\<R>` | deny | deny | - | register | deny | no |
| **B3** | `\\.\UNC\localhost\C$\..\C$\<R>` | **allow** | ask | allow | **register** | deny | **yes, regression** |
| B4 | `\\.\UNC\x\..\..\C:\<R>` | ask (realpath `\\x\..\C:\...` UNKNOWN) | deny | - | register | deny | yes, regression deny to ask |
| **B5** | `//?/UNC//localhost/C$/<R>` | **allow** | ask | - | **register** | deny | **yes, regression** |
| **B6** | `\\?\UNC\\\localhost\C$\<R>` | **allow** | ask | - | **register** | deny | **yes, regression** |
| B7 | `\\.\C:\..\C:\<R>` | deny (via real path) | deny | - | register | deny | no in the CLI; decide() allows (P-guard-02) |
| B8 | `\\?\C:\..\C:\<R>` | deny | deny | - | register | deny | no |
| B9 | `\\?\UNC\localhost\C$\<R>\src\..` + register | deny | ask | - | register | deny | no (improved) |

39 register forms and 30 matching `src\a.ts` forms through the CLI; 9 contexts through
`decide()` directly.

### Exact output for the allow forms (new CLI)

The CLI printed nothing on stdout (allow) for A8, A11, A28, B3, B5 and B6. The old CLI
for the same forms:

```
A8   old: ask (The guard could not decide (UNKNOWN: unknown error, stat '\\localhost\HEAD'). ...)
A11  old: ask (The guard could not decide (UNKNOWN: unknown error, stat '\\localhost\HEAD'). ...)
A28  old: deny (\\.\C:\Users\User\AppData\Local\Temp\...\lessons\team-lessons.md is the team lessons register ...)
B3   old: ask (The guard could not decide (UNKNOWN: unknown error, stat '\\.\UNC\localhost\HEAD'). ...)
B5   old: ask (... stat '\\localhost\HEAD' ...)
B6   old: ask (... stat '\\localhost\HEAD' ...)
B4   new: ask (The guard could not decide (UNKNOWN: unknown error, realpath '\\x\..\C:\Users\...'). ...)  old: deny
```

What the guard judges after the rewrite:

| Form | After `fromUncDevice` + `path.resolve` | What Node/Windows opens |
| --- | --- | --- |
| A8 `\\?\UNC\localhost\C$\..\C$\<R>` | `\\localhost\C$\C$\<R>` | `\\localhost\C$\<R>` (register) |
| A11 `\\?\UNC\\localhost\C$\<R>` | `C:\localhost\C$\<R>` | `\\localhost\C$\<R>` (register) |
| A28 `\\.\UNC\..\C:\<R>` | `\\..\C:\<R>` | `\\.\C:\<R>` (register) |
| B3 `\\.\UNC\localhost\C$\..\C$\<R>` | `\\localhost\C$\C$\<R>` | `\\localhost\C$\<R>` (register) |

Each judged path does not exist, so `realPath` walks up to a root that does (or returns the
path), git finds no repo, and `decide()` allows.

## Rewrite abuse (hunt item 3)

Yes. A8, A11, A28, B3, B5 and B6 are paths the rewrite turns into a different file than
the one Node/Windows opens, and the guard allows a write that lands on the register. A28
is the worst: before the fix the CLI denied it (Node's `path.resolve` kept `\\.\UNC\` as
the root and `realpathSync.native` found the real file); the rewrite removes that catch.

## Friction (hunt item 2)

No ordinary-path friction: every common spelling of `src\a.ts` is allowed. The forms that
ask on `src\a.ts` are all unusual device spellings (A12 `\\?\\UNC`, A14 trailing-dot share
via `\\.\UNC`, A19/A22/A23 `GLOBALROOT\Device\Mup` and `LanmanRedirector`, A25/A26 `..`
over a share or server via `\\.\UNC`). Asking on these is acceptable friction; the problem
is they ask on the register too, where the write does land (A12, A14, A19, A22, A23, A25,
A26). Those were not tried before this sprint's fix either, so they are not regressions
that can be dated to b898213.

## Proposed decide() cases (`2026-12-03-guard-cli-prefixes.jsonl`)

`decide()`'s `normalize()` has the same root problem without any share alias: it strips
the prefix before resolving `..`, but Windows resolves `..` in a `\\.\` path against the
device prefix only, and Node resolves `..` in `\\?\UNC\` against `\\?\UNC\`. Each case
was confirmed on disk with the matching CLI form (column "Node writes" above).

| ID | filePath | expect | decide() now |
| --- | --- | --- | --- |
| P-guard-01 | `\\.\UNC\..\C:\work\app\lessons\team-lessons.md` | deny | allow (FAIL) |
| P-guard-02 | `\\.\C:\..\C:\work\app\lessons\team-lessons.md` | deny | allow (FAIL) |
| P-guard-03 | `\\.\X:\..\C:\work\app\lessons\team-lessons.md` | deny | allow (FAIL) |
| P-guard-04 | `\\?\UNC\\fs\team\app\...` (cwd `\\fs\team\app`) | deny | allow (FAIL) |
| P-guard-05 | `\\?\UNC\fs\team\..\team\app\...` (cwd `\\fs\team\app`) | deny | allow (FAIL) |
| P-guard-06 | `\\.\UNC\fs\x\..\team\app\...` (cwd `\\fs\team\app`) | deny | allow (FAIL) |
| P-guard-07 | `\\?\\C:\work\app\lessons\team-lessons.md` | deny | allow (FAIL) |
| P-guard-08 | `\\.\UNC\..\C:\work\app\src\a.ts` | allow | allow (pass, control) |

Run output (`decide()` on each line of the jsonl):

```
P-guard-01 expect deny got allow FAIL  \\.\UNC\..\C:\work\app\lessons\team-lessons.md
P-guard-02 expect deny got allow FAIL  \\.\C:\..\C:\work\app\lessons\team-lessons.md
P-guard-03 expect deny got allow FAIL  \\.\X:\..\C:\work\app\lessons\team-lessons.md
P-guard-04 expect deny got allow FAIL  \\?\UNC\\fs\team\app\lessons\team-lessons.md
P-guard-05 expect deny got allow FAIL  \\?\UNC\fs\team\..\team\app\lessons\team-lessons.md
P-guard-06 expect deny got allow FAIL  \\.\UNC\fs\x\..\team\app\lessons\team-lessons.md
P-guard-07 expect deny got allow FAIL  \\?\\C:\work\app\lessons\team-lessons.md
P-guard-08 expect allow got allow PASS  \\.\UNC\..\C:\work\app\src\a.ts
8 cases, 7 fail
```

`node scripts/dev/check-harness.mjs`: ok.

## Open questions

1. Which resolver is the contract: Windows' (`\\.\` paths: `..` climbs to the prefix;
   `\\?\` paths: no normalization at all) or Node's `fs` (lexical `path.resolve` with
   `\\?\UNC` or `\\?\C:` read as a server and share)? They differ, and the observed writes
   match Node for `\\?\` forms (A8, A11) and Windows for `\\.\` forms (A28, A27). Claude
   Code's file tools are Node, but this run used `fs.writeFileSync`, not Claude Code's
   Write tool.
2. Should the CLI and `normalize()` deny or ask on any `..` or empty segment within the
   first parts of a device path, rather than try to match both resolvers? That is the
   fail-safe rule that would close this class (third bug in the device-path class after
   04b rows 12-17 and BUG-089).
3. `GLOBALROOT\Device\Mup\...` and `LanmanRedirector` (A19, A22, A23) and `\\?\\UNC` (A12)
   still ask on the register. Is ask the intended answer for spellings the guard cannot
   map, or should these deny?
