# Live validation for issue #7

GitHub Pages successfully deployed `94d1c8a8e0cfd8c25a88a6f77eb6eb7739008d69`, the merged #20 revision, on 2026-12-03 UTC. After publication, `/`, `/desktop.html` and all generated scripts, style sheets and font files matched a build of the approved source byte-for-byte. The browser scenarios used the public HTTPS responses.

[Issue #7](https://github.com/essarebano/essarebano.github.io/issues/7) · [PR #20](https://github.com/essarebano/essarebano.github.io/pull/20) · [Approved build and deployment](https://github.com/essarebano/essarebano.github.io/actions/runs/47219182196)

| Flow | Screenshots |
| --- | --- |
| Standalone Terminal at `/` | [Desktop welcome and version](screenshots/01-root-desktop.png) · [iPhone](screenshots/12-root-iphone.png) |
| Window lifecycle at `/desktop.html` | [Clean launcher](screenshots/02-desktop-launcher.png) · [Open Terminal](screenshots/03-desktop-terminal.png) · [Maximized](screenshots/06-desktop-maximized.png) · [Minimized](screenshots/07-desktop-minimized.png) · [Closed](screenshots/08-desktop-closed.png) |
| Floating geometry | [Keyboard adjustment](screenshots/04-desktop-keyboard-adjustment.png) · [After mouse drag](screenshots/05-desktop-mouse-moved.png) · [Recovered on reopen after reload](screenshots/09-desktop-geometry-after-reload.png) |
| Tablet touch | [iPad Mini resize panel](screenshots/10-ipad-touch-resize.png) · [iPad Mini Run output](screenshots/11-ipad-terminal-touch-run.png) |
| Compact phone | [iPhone launcher](screenshots/13-phone-launcher.png) · [iPhone Terminal](screenshots/14-phone-full-width-terminal.png) · [320 CSS pixel Terminal](screenshots/15-narrow-320-terminal.png) |
| Injected faults | [Unavailable local storage](screenshots/16-simulated-storage-unavailable.png) · [Failed lazy app download](screenshots/17-simulated-app-load-failure.png) |

Chromium 159 exercised the welcome, `help`, `clear`, and `banner` at the root. The desktop route passed launch, keyboard and pointer geometry, maximize and restore, minimize and restore, close, and saved geometry recovery. Phone and iPad checks used browser emulation. Storage denial and app-download failure were injected in isolated contexts against the deployed build.

The browser harness loaded the unmodified live responses over HTTPS using the managed CA, then rendered them in headless Chromium. Physical device and virtual keyboard checks are tracked in later milestones.
