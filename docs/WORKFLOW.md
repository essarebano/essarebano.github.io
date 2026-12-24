# Development workflow

## Set up

Use Node from `.node-version`, pnpm from `package.json`, Git and Python 3.11 or later.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm hooks:install
pnpm start
```

## Make a change

1. Branch from the latest `main`. Start with an example of the result you want.
2. Run `pnpm start` for the site or `pnpm storybook` for shared controls. Both reload as you edit.
3. Test the part you changed. `pnpm test` rebuilds first and passes its arguments to Playwright, so a focused run always covers your latest code.

   ```sh
   pnpm test tests/e2e/terminal.spec.ts --project=desktop
   node --test tests/runtime/windows.test.mjs
   ```

4. Run `pnpm check` for formatting, lint, types and unit tests. It takes about 20 seconds. `pnpm format` fixes formatting.
5. Push. The optional hook runs `pnpm verify`, which is `pnpm check` and the full browser suite.
6. Open a PR and fill in the template. Update the [changelog](../CHANGELOG.md) and any document your change affects.

Reproduce a defect in a test before fixing it. Turn repeated review findings into automated checks. Record manual results, skipped cases and emulated devices in the PR.

### If the pinned browser cannot be installed

Some cloud containers include a different Chromium and block the download. Point the tests at it with `CHROMIUM_PATH=/path/to/chromium pnpm test`. CI always uses the pinned version, so its result decides.

## What CI does

| Event | Result |
| --- | --- |
| PR opened or updated | `fast` audits dependencies and runs `pnpm check`. `build` makes one build of the site and Storybook. Six `browser` jobs share the Playwright tests and all use that build. `check` passes only if every one of them passed. A new push cancels the older run. |
| A `browser` job fails | The others still finish. The run keeps a `playwright-report` artifact for each failed job for 7 days, with a screenshot of each failure. Download it and run `pnpm exec playwright show-report <folder>`. **Re-run failed jobs** repeats only that share on the same build. |
| Merge to `main` | The same checks run again. The build that the browser tests used is saved to [Releases](https://github.com/essarebano/essarebano.github.io/releases) and waits for approval. See [Releasing](RELEASING.md). |

Dependabot groups minor and patch updates into one PR each week. Storybook packages move together, and so do React packages. Upgrade the Node runtime, `.nvmrc` and `@types/node` together when changing major versions.

## The merge gate

GitHub should require the `check` job from GitHub Actions on `main`, with branches up to date before merging. It depends on `fast`, `build` and `browser`, always runs, and fails unless all three succeeded. GitHub counts a skipped job as passing, so add any new job to both its `needs` and its first step. Keep these jobs free of path filters and failure overrides.

One ruleset, `main-1`, protects `main`. Keep these rules on under **Settings → Rules → Rulesets → main-1**:

- **Restrict deletions** and **Block force pushes**.
- **Require a pull request before merging**, with 0 required approvals while there is one maintainer, conversation resolution on, and squash as the only merge method.
- **Require status checks to pass**, with the check `check` from GitHub Actions and branches up to date. The name must match exactly. A name that no job reports blocks every PR.
- **Require linear history**.
- **Require code scanning results** from CodeQL. It uses the default setup under **Settings → Advanced Security**, so no workflow file is needed. It runs beside `check`, and a merge waits for both.

Leave the bypass list empty. In an emergency, add the administrator role, record the reason in the PR and remove it afterwards.

## After a parent PR merges

A follow-up PR can still show green checks against the old feature branch. Update it in place so reviewers see only the remaining work.

1. Confirm the parent merged and identify its destination, usually `main`. Fetch the destination and the follow-up branch. Record the follow-up diff against its original base before changing the target.
2. Merge the latest destination into the follow-up branch locally. A squash merge can give identical files different commit histories. Compare the original parent’s files with the destination, resolve conflicts and preserve any newer changes on both sides.
3. Review the resulting diff against the destination. For `main`, use `git diff --stat origin/main...HEAD` and `git diff --check origin/main...HEAD`. Confirm the parent’s changes no longer appear in the diff. Run `pnpm verify` and `pnpm audit --audit-level high`.
4. Set the PR base to the destination before pushing the updated follow-up branch. The push triggers CI against the new base. Update the PR description and evidence, check for unresolved review findings, and verify that GitHub reports a clean merge and a passing `check` on the new head.

Leave the PR open for human approval.

## The pre-push hook

`pnpm hooks:install` sets the local Git `core.hooksPath` to `.githooks`. It leaves existing hook managers and executable hooks in place. When using a manager, register `.githooks/pre-push` in its pre-push chain and pass Git’s original stdin to it.

The hook needs a clean, checked-out branch so the tests cover the commit being pushed. It ignores tag-only pushes and deletions. On failure, reproduce the first failing step, fix it, commit and retry.

To remove it, first verify `git config --local --get core.hooksPath` returns `.githooks`, then run `git config --local --unset core.hooksPath`.
