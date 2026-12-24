# Pages release and rollback

Merging to `main` tests, builds and saves the site automatically. The release then waits for one approval. There is no SHA to enter.

## Release

1. Merge the PR. The [Build and publish portfolio](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml) run tests the commit, saves the build to Releases and pauses at **deploy**.
2. Open that run and select **Review deployments → github-pages → Approve and deploy**. GitHub can also notify you when a review is waiting.
3. The run publishes the same files it tested, then compares every live HTML page with them. It fails if a page differs.
4. Open the site and run `help`, `clear` and `banner` in Terminal on desktop and a touch device.

To hold a change back, leave the run waiting or reject it. The next merge brings its own release with everything since. Only the latest `main` commit can be released, so an older waiting run is replaced or stops with a message. A merge during a deployment can cancel it, in which case approve the newer run. A request expires after 30 days.

To release `main` again without a merge, select **Run workflow** and leave the fields empty.

## One-time setup

The approval comes from the `github-pages` environment. Until it has a reviewer, a merge saves the build, skips the release and leaves a warning on the run. **Run workflow** still releases, without a second approval.

1. Open **Settings → Environments → github-pages**.
2. Turn on **Required reviewers**, add yourself and save.
3. Leave **Prevent self-review** off if you are the only reviewer. Otherwise you cannot approve your own merges.
4. Keep deployment branches limited to `main`.

## Roll back

1. Find the build in [Releases](https://github.com/essarebano/essarebano.github.io/releases) and copy its `pages-build-…` tag.
2. Select **Run workflow** on `main`, paste the tag into **rollback_build** and run it.
3. Approve the deployment when it pauses.

Prefer a build from `f88c4cb` or later. Builds from `5df5149` until just before `f88c4cb` show a character that belongs to someone else. See the [notices](../NOTICE.md#earlier-versions).

The workflow verifies the tag, source and checksum, publishes the saved files, compares the live pages and links the run from the release notes. The next approved merge replaces the rollback, so revert or fix the faulty change on `main` too. A failed live comparison after a completed deploy needs a look at the live site.

## Saved builds

Every passing `main` commit is kept as a `pages-build-<full-source-sha>` prerelease with `pages-site.zip`, `SHA256SUMS` and `build.json`. The metadata links the CI run and identifies the source commit. These files outlast the temporary Actions artifacts.

A build deployed before this process can be saved while its Pages artifact is still available. Enter its successful deployment run ID in **archive_source_run** and leave **rollback_build** empty. The workflow reads the commit from that run and requires a successful build and deployment on `main`.

Before using a release in production, rehearse the restore locally with the downloaded files:

```sh
python3 scripts/pages_release.py restore /path/to/release full-source-sha /path/to/new-site
```

Serve that directory and run the matching smoke checks. The restore requires a fresh output path and stops on a missing archive, wrong SHA or checksum mismatch. If the older artifact uses the legacy Pages ZIP format, use the baseline procedure below.

## Recover a previous build

The known 0.2.0 baseline is the Pages deployment of `5b9cb10e0360035d4a10fdd5557e5c8257e0a9c7` from [run 46790199309](https://github.com/essarebano/essarebano.github.io/actions/runs/46790199309). The GitHub artifact ZIP SHA-256 is `15e2fad5e0eed97c482f641e6907ea22d81bd6bbc98815038bceaa485114bf19`. The archived build and that commit’s workflow, Node 24, and npm lockfile describe the same baseline. The original bundle and checksum are retained in the [Pages rollback baseline release](https://github.com/essarebano/essarebano.github.io/releases/tag/pages-baseline-v0.2.0).

1. Retrieve the known-good artifact and verify its SHA-256. To check the exact artifact, use a fresh worktree of [the foundation PR](https://github.com/essarebano/essarebano.github.io/pull/19) at commit `2de3b20` with dependencies and Chromium installed. This pins the browser expectations to version 0.2.0. Extract the verified ZIP’s inner tar into its empty build directory and run the browser tests without a rebuild:

   ```sh
   mkdir -p apps/web/dist
   unzip -p /absolute/path/to/pages.zip artifact.tar | tar -xf - -C apps/web/dist
   pnpm exec playwright test
   ```

   If the artifact is unavailable, check out the recorded baseline commit in a separate worktree and run `npm ci --ignore-scripts && npm run build` with Node 24. Use that output for comparison and local smoke tests.
2. Restore the known-good application in a PR on top of current `main`, keeping the manual release workflow intact. If restoring source from before the workspace migration, adapt the source and assets to the current `apps/web` build layout. Run the checks and compare the output with the baseline smoke results before approval. After approval, merge the restoration and approve its release.
3. Verify the public SHA, repeat the browser smoke checks and record what was restored. A successful rebuild to serve locally verifies the recovery inputs, while a production rollback also requires its own approval and deployment.

### Local restoration rehearsal

On 2026-12-03 UTC, the downloaded release archive matched the recorded SHA-256. Its inner tar was extracted into an empty build directory in a detached checkout of `2de3b20` and served without rebuilding. All 14 baseline smoke tests passed using Playwright Chromium 159 on the desktop and iPad Mini emulation profiles. The checks included the banner/version, command handling, history, completion and touch shortcuts. The first OS release still needs its approved candidate SHA, device and accessibility evidence, and live deployment verification.

## Terminal regression checks

`pnpm test` builds production assets and runs Playwright with Chromium. The desktop project uses its desktop defaults and the touch project emulates iPad Mini at 768 × 1024 CSS pixels. The production tests run the shared terminal interactions both in the desktop app and at `/terminal.html`. Separate tests start at the clean launcher and cover startup, navigation, persistence and the response to a synthetic visual-viewport resize. The tests check a composing key event in the browser. Physical iPad Safari and system IME candidate selection are separate manual checks. Update both Terminal projection fixtures with the approved portfolio text and retain their interaction checks.

### Reproduce the baseline measurements

With the pinned Node, pnpm and Playwright versions, run `pnpm test`. Use a fresh browser context per test, the Playwright desktop and iPad Mini device profiles, and the local Vite production server without network or CPU throttling. Record the Playwright browser revision and device profile when comparing runs.

Use `pnpm exec playwright test tests/e2e/budget.spec.ts` to verify the initial 200 KiB compressed JavaScript limit. Record the initial script sizes in the PR alongside the tested commit. Browser timings measured locally are lab results. Field Web Vitals require a separate approved measurement plan.

## Keep issue and roadmap status aligned

Update the README in the implementation PR when an issue changes setup, features, release steps or milestone progress. Link the issue, test evidence and any open acceptance criteria in the PR. Use the project’s review status while approval or acceptance criteria are pending. Move the issue to Done after it is merged and its acceptance criteria pass, including live checks when the issue requires deployment.

## Combined Pages artifact

Run `pnpm build` in order. Vite cleans `apps/web/dist/` and emits the desktop, Terminal, 404 page and the professional directory indexes. The UI workspace then writes Storybook into `apps/web/dist/storybook/`. Upload and retain the whole directory. The Pages user site serves at the origin root. No rewrite or second deployment is required.

Check `/about/`, `/experience/`, `/projects/`, `/projects/portfolio-os/` and `/resume/` with scripting disabled. Reload `/storybook/?path=/docs/controls-button--docs` with scripting enabled and check the themed example inside the iframe. Inspect the public examples before approving a release. The [content checklist](portfolio-os/CONTENT.md) still blocks verified-content sign-off. The live check enumerates every HTML file in the restored archive, including nested indexes and Storybook’s iframe.
