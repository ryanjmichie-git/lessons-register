# GitHub Actions refs and checkout behavior

Read on: 2026-12-01.

Sources (official):
- Variables reference: https://docs.github.com/en/actions/reference/workflows-and-actions/variables
- Events that trigger workflows: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- actions/checkout README: https://github.com/actions/checkout/blob/main/README.md
- actions/setup-node README: https://github.com/actions/setup-node/blob/main/README.md

Quotes were taken from fetched page text processed by a summarizing model, so wording may differ slightly from the live page. Re-check before quoting verbatim.

Changed since: no earlier file in `docs/research/` covers this topic.

## 1. GITHUB_HEAD_REF and GITHUB_BASE_REF

- Set for: `pull_request` and `pull_request_target` events only.
- Form: bare branch name. The docs' examples are `feature-branch-1` (head) and `main` (base), not `refs/heads/...`.
- On `push`: the docs do not say "empty string" or "unset". The "only set" wording implies unset. Empty-versus-unset is Not found.
- For a pull request from a fork: Not found. The variables page says nothing about forks. The events page says events from a fork's pull request run in the base repository.
- Quote (HEAD_REF): "This property is only set when the event that triggers a workflow run is either `pull_request` or `pull_request_target`."
- Quote (BASE_REF): "This is only set when the event that triggers a workflow run is either `pull_request` or `pull_request_target`."
- URL: https://docs.github.com/en/actions/reference/workflows-and-actions/variables

## 2. GITHUB_REF and GITHUB_REF_NAME

- `GITHUB_REF` on `pull_request`: `refs/pull/<PR_NUMBER>/merge` (events page, `pull_request` table row).
- `GITHUB_REF` on `push` to a branch: `refs/heads/<branch_name>`, the updated ref.
- `GITHUB_REF_NAME` on `pull_request`: `<pr_number>/merge`.
- `GITHUB_REF_NAME` on `push` to a branch: the short branch name.
- `GITHUB_REF_NAME` has no "only set if" condition stated. `GITHUB_REF` is "only set if a branch or tag is available for the event type".
- Quote: "The ref given is fully-formed, meaning that for branches the format is `refs/heads/<branch_name>`."
- Quote (events page): "PR merge branch `refs/pull/PULL_REQUEST_NUMBER/merge`"
- Quote (events page, push): "Updated ref"
- URLs: variables page above; https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows

## 3. actions/checkout on pull_request, default inputs

- Commit checked out: the merge commit. The events page says `GITHUB_SHA` for `pull_request` is the last merge commit of the PR merge branch. The checkout README does not state this outright. It offers an example "Checkout pull request HEAD commit instead of merge commit" using `ref: ${{ github.event.pull_request.head.sha }}`, which implies the default is the merge commit.
- Detached HEAD: yes.
- Default `fetch-depth`: `1`.
- Remote-tracking refs such as `origin/main` after a default checkout: Not found. The README does not mention `origin/` refs. It says only one commit is fetched by default, for the ref or SHA that triggered the workflow.
- Quote (README): "GitHub Actions checks out in detached HEAD mode, meaning it doesn't check out your branch by default."
- Quote (README): "Only a single commit is fetched by default, for the ref/SHA that triggered the workflow."
- Quote (events page): "`GITHUB_SHA` for this event is the last merge commit of the pull request merge branch."
- URLs: https://github.com/actions/checkout/blob/main/README.md ; events page above.

## 4. actions/checkout with fetch-depth: 0

- Fetched: "all history for all branches and tags", per the `fetch-depth` input description.
- Whether `origin/<base>` exists afterwards: Not found. The README does not name remote-tracking refs. "All branches" is the only statement. Whether `git merge-base HEAD origin/<base>` works is therefore not documented there.
- `fetch-tags` input (README): "Whether to fetch tags, even if fetch-depth > 0". Default `false`.
- Quote: "Number of commits to fetch. 0 indicates all history for all branches and tags."
- URL: https://github.com/actions/checkout/blob/main/README.md

## 5. actions/checkout on push to main

- Commit: `GITHUB_SHA` for `push` is the "Tip commit pushed to the ref" (events page). `GITHUB_REF` is the pushed ref.
- Detached or on a branch: Not found. The README's detached-HEAD statement is made for the pull request trigger only. The README says `ref` defaults to "the reference or SHA for that event".
- Output of `git branch --show-current`: Not found.
- Quote (events page): "Tip commit pushed to the ref."
- Quote (README): "this defaults to the reference or SHA for that event."
- URLs: events page above; checkout README above.

## 6. Current major versions and setup-node "24"

- `actions/checkout`: examples in the README use `actions/checkout@v7`.
- `actions/setup-node`: examples in the README use `actions/setup-node@v7`.
- Accepted `node-version` forms: semver ranges; major versions (`22`, `24`); specific versions (`24.8.0`); `lts/*` style names; `*`, `latest`, `current`, `node`.
- The input is optional.
- `24` as a major version is listed as valid. `24.x` is not listed for 24 on the page. A wildcard form `12.x` appears in the input examples comment.
- Quote: "Major versions: `22`, `24`"
- Quote (input comment): "Examples: 12.x, 10.15.1, >=10.15.0, lts/Hydrogen, 16-nightly, latest, node"
- URLs: https://github.com/actions/checkout/blob/main/README.md ; https://github.com/actions/setup-node/blob/main/README.md

## Not found (summary)

- Whether `GITHUB_HEAD_REF` / `GITHUB_BASE_REF` are empty strings or unset on `push` (docs imply unset).
- Their values for fork pull requests.
- Any statement that a default checkout creates `origin/main`, or that `fetch-depth: 0` creates `origin/<base>`.
- HEAD state and `git branch --show-current` output after checkout on `push`.
- Whether the docs' `24.x` form is accepted by `setup-node` for Node 24 (not listed).

## Relevance to specs/01-lesson-check.md R1.5

- Branch name: head ref is a bare branch name on pull request events and unset (by implication) elsewhere. This matches the spec's `GITHUB_HEAD_REF` first rule, with the caveat that unset versus empty is undocumented. A check that treats empty as unset is consistent with both.
- Base: `GITHUB_BASE_REF` is a bare name, so `origin/$GITHUB_BASE_REF` is the correct form. The docs do not say that `origin/<base>` exists after a default (depth 1) checkout, and do not name remote-tracking refs after `fetch-depth: 0` either.
- Detached HEAD: documented for `pull_request` checkouts, so "current branch, else none" applies there only if `GITHUB_HEAD_REF` is empty. On `push` the docs are silent.
