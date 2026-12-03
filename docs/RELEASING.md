# Pages release and rollback

## Deploy an approved commit

1. Review the checks for the exact commit on `main` and obtain explicit approval for production. Record the full approved SHA in the release discussion.
2. Open [Build and publish portfolio](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml), select **Run workflow** on `main`, and enter that SHA in **approved_sha**. The workflow checks the approved SHA at dispatch and compares it with the current `main` tip again in the serialized deploy job. An older run or rerun fails if `main` has advanced. Review the new SHA and dispatch again.
3. Verify the deploy job’s environment and SHA. Visit the public site over HTTPS, load the assets, and run `help`, `clear` and `banner` on desktop and a touch viewport. Record the run URL and smoke results. Preserve the approved build ZIP and its checksum in the owner’s durable storage before the Actions artifact expires.

PRs and ordinary pushes to `main` run the same validation. The package and deploy jobs need a valid manual dispatch, and only deploy has Pages write access. The workflow gate takes effect after this change is merged. Obtain explicit approval for that transition as well.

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

`pnpm test` builds production assets and runs Playwright with Chromium. The desktop project uses its desktop defaults and the touch project emulates iPad Mini at 768 × 1024 CSS pixels. The production tests run the shared terminal interactions both in the desktop app and at `/terminal.html`. Separate tests start at the clean launcher and cover startup, navigation, persistence and the response to a synthetic visual-viewport resize. The tests check a composing key event in the browser. Physical iPad Safari and system IME candidate selection are separate manual checks. The 0.2 placeholder test is a copy fixture. Keep the interaction tests when owner-approved portfolio content replaces that copy.

### Reproduce the baseline measurements

With the pinned Node, pnpm and Playwright versions, run `pnpm test`. Use a fresh browser context per test, the Playwright desktop and iPad Mini device profiles, and the local Vite production server without network or CPU throttling. Record the Playwright browser revision and device profile when comparing runs.

For a single-entry baseline, measure initial JavaScript and CSS separately after `pnpm build`:

```sh
gzip -n -c apps/web/dist/assets/index-*.js | wc -c
gzip -n -c apps/web/dist/assets/index-*.css | wc -c
```

Record the byte counts against the commit. When the build gains split chunks, use the entry HTML and build manifest to add static imports and their styles to the initial total. Browser timings measured locally are lab results. Field Web Vitals require a separate approved measurement plan.


## Keep issue and roadmap status aligned

Update the README in the implementation PR when an issue changes setup, features, release steps or milestone progress. Link the issue, test evidence and any open acceptance criteria in the PR. Use the project’s review status while approval or acceptance criteria are pending. Move the issue to Done after it is merged and its acceptance criteria pass, including live checks when the issue requires deployment.
