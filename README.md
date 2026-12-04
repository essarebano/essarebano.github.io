# Live desktop homepage verification

GitHub Pages deployed `6c715e2aa9542cc1d8a4314e40edb2450984ba36` from `main` on December 4, 2026. All 12 files and the root response matched the verified release archive byte for byte. [Deployment](https://github.com/essarebano/essarebano.github.io/actions/runs/47262311902) · [Build archive](https://github.com/essarebano/essarebano.github.io/releases/tag/pages-build-6c715e2aa9542cc1d8a4314e40edb2450984ba36)

Chromium verified the empty desktop launcher, standalone Terminal, the `help`, `clear`, and `banner` commands, Settings persistence after reload, and Home navigation. Phone and tablet results use emulated touch.

- The three desktop entry URLs open the same clean launcher. [Homepage](screenshots/home.png) · [Index](screenshots/index.png) · [Desktop alias](screenshots/desktop-alias.png)
- Terminal works as a desktop window and at its standalone address. [Windowed Terminal](screenshots/desktop-terminal.png) · [Standalone Terminal](screenshots/standalone.png)
- Desktop and mobile Settings work. [Desktop Settings](screenshots/settings.png) · [Phone launcher](screenshots/phone-launcher.png) · [Phone Terminal](screenshots/phone-terminal.png) · [Phone Settings](screenshots/phone-settings.png) · [Landscape tablet Terminal](screenshots/tablet-landscape.png)
- With JavaScript disabled at 320 CSS pixels, the launcher links to the standalone Terminal fallback, which provides a working link to the GitHub profile. [Launcher fallback](screenshots/no-script-320.png) · [Standalone fallback](screenshots/standalone-no-script.png)
- Missing paths returned HTTP 404 with the default GitHub Pages page. The custom recovery page is tracked in PR #26. [Missing page](screenshots/missing.png) · [PR #26](https://github.com/essarebano/essarebano.github.io/pull/26)
