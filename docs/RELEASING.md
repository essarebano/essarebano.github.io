# Pages release and rollback

## Deploy an approved commit

1. Review the checks for the exact commit on `main` and obtain explicit approval for production. Record the full approved SHA in the release discussion.
2. Open [Build and publish portfolio](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml), select **Run workflow** on `main`, and enter that SHA in **approved_sha**. The workflow checks the approved SHA at dispatch and compares it with the current `main` tip again in the serialized deploy job. An older run or rerun fails if `main` has advanced. Review the new SHA and dispatch again.
3. Verify the deploy job’s environment and SHA. Visit the public site over HTTPS, load the assets, and run `help`, `clear` and `banner` on desktop and a touch viewport. Record the run URL and smoke results. Preserve the approved build ZIP and its checksum in the owner’s durable storage before the Actions artifact expires.

PRs and pushes to `main` run the same validation. A passing push to `main` packages the tested `apps/web/dist` and publishes a build prerelease. A separate, approved dispatch publishes to Pages.

## Find a retained build

Each successful main build is recorded as `pages-build-<full-source-sha>` in [GitHub Releases](https://github.com/essarebano/essarebano.github.io/releases). The prerelease holds `pages-site.zip`, `SHA256SUMS`, and `build.json`. The metadata links the CI run and identifies the exact source revision. The release assets outlast the temporary Actions artifact.

To retain an already deployed build while its original Pages artifact is still available, enter its approved source SHA and successful deployment run ID from the Actions URL in `approved_sha` and `archive_source_run`. The workflow checks the recorded main commit and requires a successful build and deployment in the same run. It then archives the exact files from that run. Backfill requires one available Pages artifact in the selected run. Leave `rollback_build` empty for backfill.

To restore one of these releases, get explicit approval for its full source SHA. Run [Build and publish portfolio](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml) from current `main`. Enter the approved release source in `approved_sha` and its tag or full SHA in `rollback_build`. The workflow verifies the tag, source and archive checksum, then publishes the extracted files through the same Pages environment. Read the run summary for the archived source SHA. A successful rollback links back to its run in the release notes. The deploy job holds the deployment lock while checking the restored HTML routes over HTTPS. A failed live check after a completed deploy requires investigation of the live site.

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
2. Restore the known-good application in a PR on top of current `main`, keeping the manual release workflow intact. If restoring source from before the workspace migration, adapt the source and assets to the current `apps/web` build layout. Run the checks and compare the output with the baseline smoke results before approval. After approval, merge the restoration and dispatch its new `main` SHA.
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

Check `/about/`, `/experience/`, `/projects/`, `/projects/portfolio-os/` and `/resume/` with scripting disabled. Reload `/storybook/?path=/docs/controls-button--docs` with scripting enabled and check the themed example inside the iframe. Inspect the public examples before dispatch. The [content checklist](portfolio-os/CONTENT.md) still blocks verified-content sign-off. The existing rollback smoke check enumerates every HTML file in the restored archive, including nested indexes and Storybook’s iframe.
