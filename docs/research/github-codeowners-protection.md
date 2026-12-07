# GitHub CODEOWNERS, branch protection, actions versions, hidden Unicode (spec 06 R6.1 to R6.4)

Read: 2026-12-03 (sections 9 and 10 updated the same day). Facts only. "Not found" means the page read did not say.

## 6. CODEOWNERS
Source: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners
- Locations: `.github/`, root, or `docs/`; "GitHub will search for them in that order and use the first one it finds."
- Syntax: "most gitignore rules". Not supported: escaping a leading `#` with `\`, `!` negation, `[ ]` ranges.
- Depth: a pattern without a leading slash matches at any depth (example `apps/ @octocat` = an apps directory anywhere); `/docs/` anchors at root.
  `AGENTS.md` with no slash at every depth: implied by that rule, not stated for files. `**/SKILL.md` and `.claude/**`: Not found by name.
- Last match: "the last matching pattern takes the most precedence." Owners for one pattern must be on the same line.
- Case: "CODEOWNERS paths are case sensitive, because GitHub uses a case sensitive file system."
- Branch: the file on the pull request's base branch applies (fork PR: upstream branch's file).
- Invalid line: skipped; errors shown in the repo UI and the API. Owners need explicit write access; others are not assigned.
- Size: under 3 MB, else not loaded and no owners requested.

## 7. Branch protection and rulesets
Sources: https://docs.github.com/en/rest/branches/branch-protection (update) ; https://docs.github.com/en/rest/repos/rules (create ruleset)
- Endpoint: `PUT /repos/{owner}/{repo}/branches/{branch}/protection` (admin; no wildcard in branch).
- Required top-level keys, each may be `null`: `required_status_checks`, `enforce_admins`, `required_pull_request_reviews`, `restrictions`.
  `required_status_checks`: `strict` (required), `contexts` (required; "closing down", use `checks`), `checks[]` = `{context, app_id}`;
  `app_id` omitted auto-selects, `-1` allows any app. `require_code_owner_reviews` sits inside `required_pull_request_reviews`.
- Not tested here, built from the fields above (run it only with a person's approval):
  `gh api -X PUT repos/OWNER/REPO/branches/main/protection --input body.json`, body
  `{"required_status_checks":{"strict":false,"contexts":[],"checks":[{"context":"verify (windows-latest)"},{"context":"verify (ubuntu-latest)"}]},"enforce_admins":false,"required_pull_request_reviews":null,"restrictions":null}`.
  Whether `contexts` may be `[]` when `checks` is set: Not found.
  Observed 2026-12-03 (`harness/sprint-06-eval.md`, "D6"): it may not. That body returns 422 "More than one subschema in "oneOf" matched"; with `checks` only, it succeeds.
- Matrix check names (`verify (windows-latest)`): Not found in the docs read. Branch-protection page says only "job names are unique across all workflows".
- Rulesets: `POST /repos/{owner}/{repo}/rulesets`; required `name`, `enforcement` (`disabled|active|evaluate`); optional `target`, `conditions`, `rules`, `bypass_actors`.
  Rule `required_status_checks`: `parameters.required_status_checks[]` = `{context, integration_id?}`, plus required `strict_required_status_checks_policy`.
  Rule `pull_request`: required `require_code_owner_review`, `required_approving_review_count` (0 to 10). Body example not tested.
- Recommended? Not found; the rulesets page lists advantages: "Multiple rulesets can apply to the same branch at the same time, while only one branch protection rule applies."
- Free plan: Not found for private repos. Protected-branch page: restrictions available "in public repositories owned by a GitHub Free organization"; rulesets page names Team and Enterprise plans and is silent on Free.
  Public vs private for a personal Free repo: Not found.
  Observed 2026-12-03 (`harness/sprint-06-eval.md`, "D6"): on a personal private repo under Free, branch protection and rulesets return 403 "Upgrade to GitHub Pro or make this repository public to enable this feature"; after an upgrade to Pro, branch protection can be set and the rulesets list returns `[]` (no ruleset was created).

## 8. Self-approval, code owner review, admin bypass
- Author approval. Quote: "Pull request authors cannot approve their own pull requests."
  https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/approving-a-pull-request-with-required-reviews
- Code owner review when the author is the only owner: Not found. Docs say a code owner must approve; with several owners, any one suffices.
  Combined with the line above, merge for a sole author-owner is not addressed.
- Admin bypass. Quote: "By default, the restrictions of a branch protection rule don't apply to people with admin permissions."
  "Do not allow bypassing the above settings" removes that. `enforce_admins` is the REST field; the page read did not mention it by name,
  but the REST text says `true` enforces required status checks for administrators. Rulesets: bypass list (roles, teams, apps).
- Last-pusher option: "require someone other than the last person to push to a branch to approve".
  https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches

## 9. Actions versions, Node, runners
- `actions/checkout` and `actions/setup-node` READMEs both show `@v7` in examples; same as `github-actions-refs.md` section 6, no change.
  (Claude Code docs examples use `checkout@v6`.)
- Node runtime, from each action.yml on main: checkout `runs: using: node24`; setup-node `using: 'node24'`. v7 tag files not read separately.
  README history: checkout v5 "Updated to the node24 runtime"; setup-node v5 "Upgraded action from node20 to node24"; runner v2.327.1 or later.
- checkout v7 fork block. CHANGELOG v7.0.0 quote: "Block checking out fork PR for pull_request_target and workflow_run."
  Applies to `pull_request_target` and `workflow_run` only. Plain `pull_request` from a fork is not named as blocked (the changelog is silent).
  Re-enable: input `allow-unsafe-pr-checkout`, default `false` (action.yml: required to check out fork PR code from those two events).
  Changed since: the earlier line "refuses fork pull request code by default" was too broad. v7.0.1 notes a skipped "unsafe pr check" at the input's default.
  https://raw.githubusercontent.com/actions/checkout/main/CHANGELOG.md ; https://raw.githubusercontent.com/actions/checkout/main/action.yml
- setup-node caching (README + action.yml): input `package-manager-cache` default `true`; `cache` has no default.
  v5: "Enabled caching by default with package manager detection if no cache input is provided."
  v6: quote "Caching is now automatically enabled for npm projects." Only npm, and only when `package.json` sets npm via `devEngines.packageManager`
  or top-level `packageManager`; yarn and pnpm need `cache`. v7: no caching change listed; its breaking change removes the dummy `NODE_AUTH_TOKEN`
  fallback (matters with `registry-url`). With `node-version: '24'`, no `cache`, no `packageManager` field: caching stays off per the README text.
  Behavior with no package-lock.json: Not found (README only says the lockfile hash forms the cache key and recommends committing one).
  Set `package-manager-cache: false` to disable. https://raw.githubusercontent.com/actions/setup-node/main/action.yml ; https://github.com/actions/setup-node/blob/main/README.md
- Node 20 removed 2026-09-23. Quote: runners "use Node 24 for JavaScript actions"; opt-out variable gone. Deprecation warning for older majors: Not found.
  What happens to an action still declaring `node20`: Not found. https://blog.github.com/changelog/2026-09-23-node-20-is-no-longer-available-in-github-actions/
- Runners: `macos-latest` = macOS 26 arm64 (3 vCPU, 7 GB); "Use of the standard GitHub-hosted runners is free and unlimited on public repositories."
  `windows-latest` = Windows 2025 (VS 2026); `ubuntu-latest` = Ubuntu 24.04. https://docs.github.com/en/actions/reference/runners/github-hosted-runners

## 10. Hidden and bidirectional Unicode
- GitHub warnings: 2021-10-31 bidirectional text (CVE-2021-42574); 2025-05-01 widened to "hidden Unicode text". Character list: Not found in either changelog.
  Tag characters: not discussed in the page body (title of a linked article only). Does the warning cover U+E0000..E007F: Not found.
  https://github.blog/changelog/2025-05-01-github-now-provides-a-warning-about-hidden-unicode-text/
- Pillar Security "Rules File Backdoor" (secondary). Quote: "Using zero-width joiners, bidirectional text markers, and other invisible characters". Does not name zero-width non-joiner.
  https://www.pillar.security/blog/new-vulnerability-in-github-copilot-and-cursor-how-hackers-can-weaponize-code-agents
- Bidi controls, names as printed in the UAX #9 table (page text read; https://unicode.org/reports/tr9/):
  U+202A LEFT-TO-RIGHT EMBEDDING, U+202B RIGHT-TO-LEFT EMBEDDING, U+202C POP DIRECTIONAL FORMATTING, U+202D LEFT-TO-RIGHT OVERRIDE,
  U+202E RIGHT-TO-LEFT OVERRIDE, U+2066 LEFT-TO-RIGHT ISOLATE, U+2067 RIGHT-TO-LEFT ISOLATE, U+2068 FIRST STRONG ISOLATE,
  U+2069 POP DIRECTIONAL ISOLATE, U+200E LEFT-TO-RIGHT MARK, U+200F RIGHT-TO-LEFT MARK, U+061C ARABIC LETTER MARK.
  These are the UAX #9 table names; they were not checked against UnicodeData.txt (see below).
- Zero-width and tag names: NOT verified from unicode.org text. The chart PDFs (http://www.unicode.org/Public/18.0.0/charts/PDF/U2000.pdf,
  UE0000.pdf, U0600.pdf, UFE70.pdf) came back as compressed binary; the fetch tool could not read them and no PDF renderer is installed here.
  NamesList.txt (https://www.unicode.org/Public/UCD/latest/ucd/NamesList.txt, 2.1 MB) was read only to U+03A6, short of every code point needed.
  Only cross-reference aliases seen there: "zero width space", "word joiner", "zero width no-break space".
  Names below are the summarizer's recall, unconfirmed against UnicodeData.txt: U+200B ZERO WIDTH SPACE, U+200C ZERO WIDTH NON-JOINER,
  U+200D ZERO WIDTH JOINER, U+2060 WORD JOINER, U+FEFF ZERO WIDTH NO-BREAK SPACE; Tags block U+E0000..U+E007F, U+E0001 LANGUAGE TAG,
  U+E0020 TAG SPACE, U+E007F CANCEL TAG. UnicodeData.txt lists control and format names in field 1 (some controls use `<control>`); not checked.
- Confirmed by the main session, 2026-12-03, from https://www.unicode.org/Public/UCD/latest/ucd/UnicodeData.txt (Unicode 18.0.0), field 1:
  every name above, the 12 bidi and the 5 zero-width, matches; all are category `Cf`. In the Tags block, U+E0001 LANGUAGE TAG and
  U+E0020..U+E007F (TAG SPACE, TAG LATIN CAPITAL LETTER A, ..., TAG TILDE, CANCEL TAG) are assigned; U+E0000 and U+E0002..U+E001F are not listed.
- Run by the main session, 2026-12-03, Node 24.14.1: `/\p{Default_Ignorable_Code_Point}/u` matches every code point above, and
  U+00AD, U+034F, U+115F, U+180E, U+2061..U+2064, U+206A..U+206F, U+3164, U+FE0F, U+E0100..U+E01EF; not U+2028. With
  `\p{Bidi_Control}` it matches 4,174 code points (Bidi_Control adds none). `/\p{RGI_Emoji}/v` matches a ZWJ family, U+2764 U+FE0F
  and the Scotland tag flag whole; after U+1F600, U+E0100.. are left over. Property definition: https://www.unicode.org/reports/tr44/ (not read).
- Tag characters U+E0000..U+E007F as a prompt-injection vector (secondary, labelled; search-result summaries, pages not fetched):
  Microsoft Security Blog 2026-09-03 "ASCII smuggling" (block is "a shadow copy of the printable ASCII characters");
  Cisco https://blogs.cisco.com/ai/understanding-and-mitigating-unicode-tag-prompt-injection ;
  AWS https://aws.amazon.com/blogs/security/defending-llm-applications-against-unicode-character-smuggling ;
  https://www.microsoft.com/en-us/security/blog/2026/09/03/ascii-smuggling/
