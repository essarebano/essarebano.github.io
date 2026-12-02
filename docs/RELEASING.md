# Pages release and rollback

## Deploy an approved commit

1. Review the checks for the exact commit on `main` and obtain explicit approval for production. Record the full approved SHA in the release discussion.
2. Open [Build and publish portfolio](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml), select **Run workflow** on `main`, and enter that SHA in **approved_sha**. If `main` has advanced, the dispatch fails and a new approval is needed.
3. Verify the deploy job’s environment and SHA. Visit the public site over HTTPS, load the assets, and run `help`, `clear` and `banner` on desktop and a touch viewport. Record the run URL and smoke results. Preserve the approved build ZIP and its checksum in the owner’s durable storage before the Actions artifact expires.

PRs and ordinary pushes to `main` run the same validation. The package and deploy jobs need a valid manual dispatch, and only deploy has Pages write access. The workflow gate takes effect after this change is merged. Obtain explicit approval for that transition as well.

## Recover a previous build

The known 0.2.0 baseline is the Pages deployment of `5b9cb10e0360035d4a10fdd5557e5c8257e0a9c7` from [run 46790199309](https://github.com/essarebano/essarebano.github.io/actions/runs/46790199309). The GitHub artifact ZIP SHA-256 is `15e2fad5e0eed97c482f641e6907ea22d81bd6bbc98815038bceaa485114bf19`. The archived build and that commit’s workflow, Node 24, and npm lockfile describe the same baseline. A permanent baseline tag requires owner approval.

1. Retrieve the known-good artifact and verify its SHA-256. If the artifact is unavailable, check out the recorded commit in an isolated worktree and run `npm ci --ignore-scripts && npm run build` with Node 24. Keep the recovered output for comparison and local smoke tests.
2. Restore the known-good application in a PR on top of current `main`, keeping the manual release workflow intact. If restoring source from before the workspace migration, adapt the source and assets to the current `apps/web` build layout. Run the checks and compare the output with the baseline smoke results before approval. Deploy the approved restoration using the steps above.
3. Verify the public SHA, repeat the browser smoke checks and record what was restored. A successful rebuild to serve locally verifies the recovery inputs, while a production rollback also requires its own approval and deployment.

## Terminal regression checks

`pnpm test` builds production assets and runs Playwright with Chromium. The desktop project uses its desktop defaults and the touch project emulates iPad Mini at 768 × 1024 CSS pixels. The tests check a composing key event in the browser. Physical iPad Safari and system IME candidate selection are separate manual checks. The 0.2 placeholder test is a copy fixture. Keep the interaction tests when owner-approved portfolio content replaces that copy.
