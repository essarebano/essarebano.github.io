# Pull request quality gate spike

## Decision

Use the existing GitHub Actions job named `check` as the merge gate for `main`. The job installs from the frozen pnpm lockfile, audits dependencies, runs Prettier, ESLint and TypeScript, runs the targeted Node unit suite, then builds the application and tests that build with Playwright. New feature regressions get focused unit tests as needed. [Prettier CLI](https://prettier.io/docs/cli/) · [ESLint CLI](https://eslint.org/docs/latest/use/command-line-interface#--max-warnings) · [Playwright CI](https://playwright.dev/docs/ci)

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test:unit` and `pnpm test` locally. Add focused Node tests as `tests/**/*.test.mjs`. Use `gh pr checks <number> --watch` to follow the same checks on GitHub.

Use the PR template as a reviewer checklist. CI verifies the automated checks and reviewers confirm manual acceptance, documentation and outstanding findings. No extra workflow needs to parse PR text.

## After a parent PR merges

A follow-up PR can still show green checks against the old feature branch. When checking that PR, update it in place so reviewers see only the remaining work.

1. Confirm the parent merged and identify its destination, usually `main`. Fetch the destination and the follow-up branch. Record the follow-up diff against its original base before changing the target.
2. Merge the latest destination into the follow-up branch locally. A squash merge can give identical files different commit histories. Compare the original parent’s files with the destination, resolve conflicts and preserve any newer changes on both sides.
3. Review the resulting diff against the destination. For `main`, use `git diff --stat origin/main...HEAD` and `git diff --check origin/main...HEAD`. Confirm the parent’s changes no longer appear in the diff. Run `pnpm verify` and `pnpm audit --audit-level high`.
4. Set the PR base to the destination before pushing the updated follow-up branch. The push triggers CI against the new base. Update the PR description and evidence, check for unresolved review findings, and verify that GitHub reports a clean merge and a passing `check` on the new head.

Leave the PR open for human approval. [Publishing to Pages](RELEASING.md) requires its own approval.

## Enforce it on main

| Setting | Value |
| --- | --- |
| Target | `refs/heads/main` |
| Required status check | `check` from the GitHub Actions app |
| Require a branch up to date | Enabled |
| Emergency bypass | Preserve the existing administrator bypass |
| Pages publication | Manual workflow dispatch with the approved SHA |

GitHub can match a check to an expected app. Its strict status rule keeps the test result tied to the current base branch. The `check` job is unconditional for PRs to `main`. Keep it free of path filters and failure overrides. The `deploy` job is conditional and stays outside the merge gate. [GitHub ruleset settings](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) · [Required check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

The existing `main-2` ruleset had an empty required-check list. Add `check` there after it reports green on the foundation PR, retaining the existing restriction on who can update `main`. Merge foundation PR #19 first. Then update PR #5 from the new `main` and review its fresh `check` result so it uses the workspace checks. The admin bypass is for emergencies. Record the reason and follow-up in the PR if it is used.

## Verify the rollout

- [ ] Confirm an unformatted file fails `pnpm format:check` and a lint error or warning fails `pnpm lint`.
- [ ] Confirm a failed assertion fails the test step and the production browser suite runs successfully on a clean build.
- [ ] Confirm GitHub reports `check` from GitHub Actions on the current PR head and lists it as required for `main`.
- [ ] After merging #19, update #5 from `main` and confirm the current revision reports the expanded `check` before it is merged.

## When to revisit

Keep one required job while the repo has one web application. If another package or slower suite makes feedback materially slower, separate the checks and keep an unconditional aggregate job that requires each check to succeed. Add coverage thresholds after there is enough application code and test history to set a useful threshold. Consider code-owner review for workflow changes when there is a second eligible reviewer. [GitHub status check behavior](https://docs.github.com/en/pull-requests/reference/status-checks)

## Local feedback and merge evidence

Run `pnpm hooks:install` once per clone. This sets the local Git `core.hooksPath` to `.githooks`. The installer leaves existing hook managers and executable hooks in place. When using a manager, register `.githooks/pre-push` in its pre-push chain and pass Git’s original stdin to it. To remove this repo’s installation, first verify `git config --local --get core.hooksPath` returns `.githooks`, then run `git config --local --unset core.hooksPath`.

Push the checked-out branch from a clean tree. The hook compares the outgoing branch SHA to HEAD and runs `pnpm verify` once for the push. It ignores tag-only pushes and deletions. On failure, reproduce the first failing step, fix it, commit and retry. CI verifies the pushed revision independently and adds a frozen install and dependency audit.

This is the project’s software factory workflow. Start each change with a concrete acceptance example. Reproduce defects in a test, keep the smallest useful fix and turn repeated review findings into mechanical checks. Record manual findings, skipped cases and rollback instructions in the PR. Human reviewers decide content accuracy, design quality, exceptions and release readiness. Never automate approval or mark an emulated check as physical-device evidence.
