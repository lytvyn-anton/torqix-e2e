# 1. No `pull_request` trigger

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

The repository is public and its E2E workflow uses secrets: test account credentials, tokens that read the private app repository and write commit statuses on it, and the encryption key for debug artifacts. A `pull_request` workflow runs code from the PR, and on a public repository anyone can open one.

## Decision

No workflow runs on `pull_request`.

- `check.yml` runs on `push` to any branch. It has read-only permissions and uses no secrets or environment, so it is safe for any branch.
- `e2e.yml` runs on `repository_dispatch` (sent by the app repository's build workflows) and `workflow_dispatch`. Both run the file from the default branch, and the job uses the `e2e-staging` environment, which only `main` may use.

## Consequences

- A change to `e2e.yml` or to the suite is tested on CI only after it is merged. Locally, `npm run check` and a run on an emulator or simulator come first.
- Starting the E2E workflow on a feature branch is rejected by the environment rule (it was seen to fail with "Branch is not allowed to deploy to e2e-staging"). Do not loosen it to get around this.
- Dependabot PRs get the `check` run only.
