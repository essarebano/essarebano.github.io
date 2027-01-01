# Working on Portfolio OS

Start at the repository root. Check `git status -sb` and preserve existing work. Use a scoped branch. Use the [documentation map](docs/README.md) to find the contracts for the area you are changing, and read the [SPEC](docs/portfolio-os/SPEC.md), [roadmap](docs/portfolio-os/ROADMAP.md) and [ADRs](docs/decisions/) before changing scope or architecture. Approved user requirements take precedence. Ask about material changes to scope or architecture and record decisions. Preserve version history.

## Paths

| Area | Start here |
| --- | --- |
| Office homepage | `apps/web/index.html` and `apps/web/src/office/main.js`. `solid/` holds the 3D scene and `hamster/` holds Hammy. Run `pnpm sprites` after changing his body or a pose. See the [file table](docs/portfolio-os/OFFICE.md#files). |
| Skyway HEX | `apps/web/race.html` and `apps/web/src/office/race-page.js`. Rules, events and goals are in `race.js`, `traffic.js`, `rules.js` and `goals.js`. See [how it is built](docs/portfolio-os/OFFICE.md#how-the-race-is-built). |
| Desktop and mobile | `apps/web/src/desktop/main.tsx` composes the host. `apps.ts` defines the registry, and `AppContent.tsx` gives each app its view. `session.ts`, `address.ts`, `useViewport.ts` and `useEditor.ts` hold the open windows, the links, the measured stage and the open file. `WindowFrame.tsx`, `useWindowMotion.ts`, `Settings.tsx`, `storage.ts` and `desktop.css` handle chrome and preferences. |
| Wallpaper | `apps/web/src/desktop/Wallpaper.tsx` and `Gradient.tsx`, with the scene in `desktop/wallpaper/`. See [Wallpaper](docs/portfolio-os/WALLPAPER.md). |
| UI system | `packages/ui/src/index.ts`, `styles.css` and adjacent `*.stories.tsx`. Colors, padding and other shared numbers are tokens in `tokens.css`, never loose values. `pnpm check` enforces [the token rule](docs/portfolio-os/DESIGN.md#the-token-rule). Configure docs in `packages/ui/.storybook/`. See [design](docs/portfolio-os/DESIGN.md). |
| Art catalog | `apps/web/src/workshop/` holds a story and a page of text for each piece of art, app and Terminal drawing, with `apps/web/storybook.vite.ts` for sample data. Add new pieces there. See [ADR 0011](docs/decisions/0011-art-catalog.md). |
| Portfolio | `content/portfolio.md` → `apps/web/build/{content.ts,pages.tsx}` → `apps/web/src/portfolio/` and Terminal. See [content review](docs/portfolio-os/CONTENT.md). |
| Terminal and files | Start at `apps/web/src/terminal/Terminal.tsx`. `usePrompt.ts` holds the prompt and `conversation.ts` answers plain words. The same folder holds dialogue, file navigation, progress and the voice worker, `desktop/FileApps.tsx` for file apps and `adapters/guest-files.ts` for shared storage. See [Terminal](docs/portfolio-os/TERMINAL.md). Standalone entry at `apps/web/terminal.html` and `terminal/main.tsx`. |
| Headless behavior | `packages/runtime/src/windows.ts`, `packages/shell/src/`, `packages/filesystem/src/`. Use workspace exports. Boundary checks live in `eslint.config.mjs` and `tests/lint/`. |
| Licensing | [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) and `apps/web/public/licenses/`. Add a row and a license text for each shipped library, font or third-party asset. |
| Build and release | `apps/web/vite.config.ts`, `apps/web/public/`, `.github/workflows/check.yml`, `scripts/pages_release.py`, `scripts/publish-pages-build.sh`, [runbook](docs/RELEASING.md). Generated `apps/web/dist/` stays out of Git. |

## Commands

Use Node from `.node-version`, pnpm from the root `packageManager`, Git and Python 3.11+. Run from the workspace root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm hooks:install
pnpm start
```

| Task | Command |
| --- | --- |
| Component development | `pnpm storybook` on port 6006 |
| Fast checks | `pnpm check` runs the five checks below |
| Formatting | `pnpm format:check` or `pnpm format` to write changes. Review Markdown manually. |
| Boundaries and types | `pnpm lint` and `pnpm typecheck` |
| Unit and packaging | `pnpm test:unit` and `python3 -B -m unittest discover -s tests/release` |
| One suite | `node --test tests/runtime/windows.test.mjs` or `pnpm test tests/e2e/tiling.spec.ts --project=touch`, which rebuilds first |
| Another Chromium | Prefix browser tests with `CHROMIUM_PATH=/path/to/chromium` only where the pinned one cannot be installed |
| Terminal regression | `node --test tests/terminal/*.test.mjs` and `pnpm test tests/e2e/discovery.spec.ts tests/e2e/terminal.spec.ts tests/e2e/filesystem.spec.ts tests/e2e/file-apps.spec.ts` |
| Motion regression | `pnpm test tests/e2e/motion.spec.ts`. See the [motion contract](docs/portfolio-os/DESIGN.md#window-motion). |
| Build and inspect | `pnpm build` then `pnpm preview`. Web builds first, then Storybook at `/storybook/`. Running `pnpm build:web` alone cleans both outputs. |
| Browser checks | `pnpm test` rebuilds and runs desktop Chromium and iPad Mini emulation. See `playwright.config.ts`. |
| Before review | `pnpm verify` runs `pnpm check` and `pnpm test`. Run `pnpm audit --audit-level high` with registry access. |

## Shipping workflow

When asked to check a PR, fix conflicts and update its branch and description as part of the check. If its parent has merged, [retarget the follow-up PR](docs/WORKFLOW.md#after-a-parent-pr-merges) to the branch that received the parent. Rerun checks and verify mergeability on the latest commit. Merge and deployment approvals remain separate.

1. Identify the requirement, issue and observable acceptance case. Implement the smallest coherent change. Add a failing example for a regression and a story for each shared control. Keep guest text inert, preserve CSP, exclude secrets and private material. Never invent career facts.
2. Let deterministic checks enforce repeatable rules. The opt-in [pre-push hook](.githooks/pre-push) verifies a clean checked-out branch and runs `pnpm verify`. CI independently checks the pushed SHA with a frozen install and audit. See [hook setup and recovery](docs/WORKFLOW.md#the-pre-push-hook). Never bypass failing gates.
3. Ask an independent critic to inspect the actual diff and evidence for correctness, UX, accessibility, security, maintainability and boundaries. Fix and retest. If no separate reviewer is available, disclose self-review. Turn repeatable findings into regression checks.
4. Update README and the [changelog](CHANGELOG.md) when completing an issue. Link incomplete criteria and decisions to follow-up issues. Include changed paths, requirement IDs, commands, results, failures, assumptions, deviations and manual gaps in the [PR](.github/pull_request_template.md). Distinguish emulation from physical devices.
5. Check the current head and required GitHub result. Obtain explicit human approval before merging. A merge prepares a release that waits for the owner in the `github-pages` environment. Never approve a deployment, start **Run workflow** or change that environment’s rules without an explicit request.
