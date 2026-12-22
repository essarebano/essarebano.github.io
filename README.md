# 🖥️ Portfolio

> A personal portfolio. An engineering playground. An ongoing experiment.

[![Version](https://img.shields.io/github/package-json/v/essarebano/essarebano.github.io?filename=package.json&label=version)](https://github.com/essarebano/essarebano.github.io/blob/main/package.json)
[![Build](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml)
![Status: in development](https://img.shields.io/badge/status-in%20development-yellow)
[![GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-222222?logo=github)](https://essarebano.github.io/)

An interactive, browser-based portfolio exploring software engineering, creative interfaces, and simulated computing environments.

**[🌐 Explore the portfolio](https://essarebano.github.io/)** · **[🗺️ Follow development](https://github.com/essarebano/essarebano.github.io/issues)**

---

## 👋 About

More than a traditional developer portfolio, this project is a personal space for engineering, experimentation, and creative exploration.

What began as an interactive terminal is gradually evolving into a desktop-inspired computing environment where professional work, applications, technical experiments, and interactive experiences coexist.

## 💡 Motivation

Why build another traditional portfolio when I can build something I would enjoy exploring?

This project gives me the freedom to explore ideas beyond conventional application development, challenge my technical capabilities, and turn curiosity into something tangible.

It is an opportunity to explore:

- Software architecture and application design
- Human-computer interaction
- Retro computing experiences
- Browser-based application runtimes
- Interactive simulations
- Modern engineering practices

## ✨ Features

### Current experience

The Office is the interactive homepage. Double-click or double-tap the main monitor to zoom in, or select **Start computer**. With the keyboard, focus the monitor and press Enter. The steaming sweet potato marks startup. Skip startup and reduced motion take you straight to Guest login. Choose **Log In** to open the portfolio.

The room comes as a low-poly 3D diorama and an interactive 2D Canvas version. Use the **2D** or **3D** button in the header to switch. The choice is remembered on the device. Browsers without WebGL 2, or that lose their graphics context, use 2D. In both, drag from anywhere to look around. The room holds its angle until you double-tap an empty area. **Reduce motion** locks the camera and stops the animations. To animate the room anyway, open **Room settings** and turn on **Animations**.

The desk screens sleep after 30 seconds of inactivity. Select a screen, the keyboard or the mouse to wake them together. A manually switched-off portrait monitor stays off until you turn it back on. Select the laptop or Mac mini to connect it to the screens, or use the KVM to switch between them.

The visitor’s local time sets the sky, window light, workstation and TV. Tap the window to cycle through lighting previews. Use **Room settings** in the header to return to local time. The wall clock and calendar always follow real local time. Select either for a closer look at the moving hands or the month, date and weekday.

| Local time | Main monitor | Portrait monitor | TV |
| --- | --- | --- | --- |
| 5 am to noon | Website and developer tools | Code editor | News |
| Noon to 5 pm | Video meeting | Team chat | Off until the first tap |
| 5 pm to 5 am | Video player | Illustrated articles | Game with the Steam Deck on |

Clouds pass behind the palms, and fireflies appear at sunset. The desk lamp illuminates drifting dust. Turn the lamp off to extinguish the beam and particles. The TV and both desk monitors run short pixel animations, from the scrolling news ticker to a sailboat crossing the bay. Sleeping and powered-off displays stay still. Enable **Reduce motion** in Settings or your system preferences for a still scene with a live clock.

Tap the TV or controller pegboard to cycle through News, Reality Show, Series and Movie. Powering on the Steam Deck adds Game after Movie. The TV briefly confirms the power change. The PS4 and gamepad still jump straight to a game. Changing the sky from dusk to night at 8 pm preserves your channel and power choices.

The morning coffee steams until the mug is empty. Tap to sip or refill it. Select the laptop bag to open and close it. Tap the chair or plush once for a nudge, twice for a spin or three times in quick succession for a four-second flight. Dedenne sleeps there, turns with the chair and reacts to each push: startled by a nudge or spin, braced for liftoff and dizzy after a spin or landing. It then blinks for a few seconds, sighs and dozes off. Smoke and embers mark the launch, and dust marks the landing. The chair respects the sound and motion settings. With reduced motion, Dedenne still changes expression but nothing moves. After editing the plush in `apps/web/src/office/dedenne/`, run `pnpm sprites` to update the 2D sprite sheet.

Select the headphones to play or pause **After Hours**. **Mute sound** silences music, effects and the startup chord. The choice is remembered on the device. Select **Unmute sound** before starting a track. Terminal speech has its own control and plays only after you open the companion. If your browser cannot start audio, you can retry and read the full reply.

The launcher shows Profile & CV, Project explorer, Terminal, Architecture and Settings. The computer mark opens About PortfolioOS, which also leads back to the office. Portfolio keeps About, Projects and GitHub available. Window lists running apps on larger screens. Open Settings to switch between floating and tiled windows, change the theme, reduce motion or reset guest files after confirmation.

Profile & CV and Project explorer share [public preview content](content/portfolio.md) with Terminal and the static routes `/about/`, `/experience/`, `/projects/`, `/projects/portfolio-os/` and `/resume/`. They work without JavaScript. The [owner checklist](docs/portfolio-os/CONTENT.md) tracks the pending case study, career details and CV under [#8](https://github.com/essarebano/essarebano.github.io/issues/8).

On wider screens, multiple app windows can stay open. After you open an app, the bottom taskbar shows familiar launcher icons beside **Open**, **Focus** and **Restore**. On compact screens, apps open fullscreen. Use **Home** or browser Back to return to the launcher and keep your session available.

In **Project explorer**, select **Try in Terminal** and press **Run** on the example. If you already have a draft, choose **Read project file** to keep it. Choose **How this file is read** for a source walkthrough, or **Back to project** to return. The [direct project page](https://essarebano.github.io/projects/portfolio-os/) offers the same command for the standalone Terminal.

Open **Terminal** and ask “What are you capable of?” or “What is this built with?” For a guided tour, choose **Browse projects** and follow the files. The [terminal guide](docs/portfolio-os/TERMINAL.md) covers the optional discovery, keyboard controls and local storage.

Terminal supports the following features.

- Interactive command execution
- Command history and autocomplete
- Case-insensitive commands
- ASCII welcome banner
- Keyboard and touch interaction

### Explore the terminal

| Command | Description |
| --- | --- |
| `help` | Discover available commands |
| `whoami` | Get to know me |
| `projects` | Explore my projects (placeholder) |
| `skills` | Explore my technical skills (placeholder) |
| `experience` | View my professional experience (placeholder) |
| `github` | Display my GitHub profile link |
| `banner` | Replay the welcome banner |
| `clear` | Clear the terminal |
| `pwd` | Show the working directory |
| `cd [path]` | Change folders, or return home without an argument |
| `ls [-a] [path]` | List virtual files, including hidden names with `-a` |
| `cat path` | Read a virtual text file |

> Approved content for `projects`, `skills` and `experience` is tracked in [issue #8](https://github.com/essarebano/essarebano.github.io/issues/8).

## 🛠️ Technology stack

### Current implementation

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Node.js 26](https://img.shields.io/badge/Node.js-26-339933?logo=nodedotjs&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

React, TypeScript and Vite power `apps/web`. Shared Tailwind CSS controls and Storybook live in [packages/ui](packages/ui/). The workspace uses the Node.js 26 LTS release pinned in `.node-version` and pnpm.

### Desktop runtime

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=black)
![Zustand](https://img.shields.io/badge/Zustand-443E38)
![Monorepo](https://img.shields.io/badge/architecture-monorepo-8250DF)

The desktop uses a headless Zustand window runtime. Each frame manages its own interruptible [window motion](docs/portfolio-os/DESIGN.md#window-motion). Dragging tracks the pointer directly. Minimize sends the app to its taskbar shortcut and keeps the session alive. Enable Reduce motion in Settings or in your operating system to skip transitions. Terminal, File explorer and Text editor share a virtual filesystem. Process services are planned.

## 🏗️ Architecture

Portfolio OS builds one static site from a React host and four private workspace packages. The [implementation review](docs/portfolio-os/IMPLEMENTATION-REVIEW.md) covers scalability, working demos and the remaining release gaps. The [architecture guide](docs/portfolio-os/ARCHITECTURE.md) maps the code and data flow.

| Package | Responsibility | Try it |
| --- | --- | --- |
| [Runtime](packages/runtime/src/windows.ts) | Window state and deterministic tiling | Tile Settings and Terminal, then return to floating. |
| [Filesystem](packages/filesystem/src/index.ts) | Revisioned guest files, permissions and quotas | Run `cat /portfolio/README.txt` in Terminal. |
| [Shell](packages/shell/src/index.ts) | Command catalog and a separately tested parser | Run `help` in Terminal. Use `node --test tests/shell/parser.test.mjs` for quoting, pipes and redirects. Pipeline execution remains planned. |
| [UI](packages/ui/src/index.ts) | Tailwind tokens and React controls | Run `pnpm storybook` and switch the toolbar theme. |

### Portfolio OS specification

Open the Portfolio OS desktop directly at [`/desktop.html`](https://essarebano.github.io/desktop.html). The standalone Terminal is available at [`/terminal.html`](https://essarebano.github.io/terminal.html). Revision 1.2 describes the nine-app target. Start with the [product requirements](docs/portfolio-os/SPEC.md), the [baseline review](docs/portfolio-os/REVIEW.md) and the [delivery roadmap](docs/portfolio-os/ROADMAP.md).

[📐 Read the original architecture proposal](https://github.com/essarebano/essarebano.github.io/pull/5)

## 🗺️ Roadmap

The project evolves through incremental, milestone-based development.

| Version | Milestone | Status |
| --- | --- | --- |
| `0.2.0` | Interactive terminal | ✅ Implemented |
| `0.3` | Architecture and workspace foundation | [Workspace foundation complete](https://github.com/essarebano/essarebano.github.io/issues/6) |
| `0.4` | Desktop environment and portfolio | [Window runtime](https://github.com/essarebano/essarebano.github.io/issues/7) and [desktop and mobile sessions](https://github.com/essarebano/essarebano.github.io/issues/9) complete · [Verified portfolio content pending](https://github.com/essarebano/essarebano.github.io/issues/8) |
| `0.5` | Virtual filesystem and text editor | [Virtual filesystem](https://github.com/essarebano/essarebano.github.io/issues/11) and [shared file apps](https://github.com/essarebano/essarebano.github.io/issues/12) complete |
| `0.6` | Restricted shell and execution engine | [Parser merged](https://github.com/essarebano/essarebano.github.io/pull/33) · [Terminal execution pending](https://github.com/essarebano/essarebano.github.io/issues/13) |
| `0.7` | Process management and system monitor | 📋 [Job lifecycle and System monitor planned](https://github.com/essarebano/essarebano.github.io/issues/14) |
| `0.8` | Window tiling and advanced settings | [Tiling, preference migration and confirmed reset](https://github.com/essarebano/essarebano.github.io/issues/15) |
| `0.9` | Architecture explorer and simulation | Architecture viewer links to diagram and decision sources · [Simulation pending](https://github.com/essarebano/essarebano.github.io/issues/16) |
| `1.0` | Stable Portfolio OS release | 🎯 Target |

Milestones represent development goals rather than fixed release dates. Follow the [development tracker](https://github.com/essarebano/essarebano.github.io/issues) for progress.

## 🧭 Engineering philosophy

| Principle | Philosophy |
| --- | --- |
| Simplicity | Complexity should be justified, not assumed. |
| Maintainability | Code should be understandable and adaptable. |
| Accessibility | Interfaces should accommodate different ways of interacting. |
| Performance | Measure before optimizing. |
| Reliability | Favor predictable and verifiable behavior. |
| Privacy | Collect only what is necessary. |
| Delivery | Build incrementally and validate continuously. |
| Curiosity | Never stop exploring. |

## Component documentation

Run `pnpm storybook` for component development. The [design guide](docs/portfolio-os/DESIGN.md) explains the tokens, controls and themes. Run `pnpm build` then `pnpm preview` to inspect the combined Pages artifact. Open `/storybook/` on the preview server. It becomes public on the next approved release.

## 📦 Delivery and infrastructure

The portfolio is hosted on GitHub Pages and uses GitHub Actions for continuous integration and deployment.

Pull requests and pushes to `main` run a frozen install, dependency audit, Prettier, ESLint, type checking, targeted unit tests and production browser tests. Reviewers use the pull request checklist and verify the required `check` result. Successful main builds are retained as SHA-tagged GitHub prereleases. Publishing or rolling back the live site requires a manual workflow dispatch with an approved source SHA. See [the Pages release and rollback runbook](docs/RELEASING.md) and [the PR quality gate decision](docs/PR-QUALITY-SPIKE.md).

Use the Node version in `.node-version` and the pnpm version in `package.json`. Upgrade the Node runtime and `@types/node` together when changing major versions. Dependabot still opens minor and patch updates for the typings.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm hooks:install
pnpm start
```

Open `/` on the local server to explore the interactive Three.js office. Double-click or double-tap the main monitor or select Start computer, then choose Log In to reach the existing portfolio. Guest login is a visual transition and collects no credentials. Go directly to `/desktop.html` for the original launcher or `/about/` for the profile. On wider screens, use the title or Resize handle to move or resize a window, and use the taskbar to switch apps. On compact screens, Home or browser Back returns to the launcher and keeps the app session available. Reload starts with an empty desktop and retains preferences, recent command history and floating bounds. The standalone 0.2-style experience is available at `/terminal.html`. The production build and `pnpm preview` serve the recovery page with HTTP 404 for missing addresses. The page links to the desktop, project list, profile and Terminal and works without JavaScript.

Run `pnpm check` for fast feedback or `pnpm verify` for the full suite, including the built site and Storybook. The optional pre-push hook runs this suite for a clean checked-out branch. When a parent PR merges, [update the follow-up PR](docs/PR-QUALITY-SPIKE.md#after-a-parent-pr-merges) and verify it against the new base. See [AGENTS.md](AGENTS.md) for the path map and commands and [CHANGELOG.md](CHANGELOG.md) for unreleased changes.

Live verification for [the deployed `a6763f1` build](https://github.com/essarebano/essarebano.github.io/actions/runs/47499590625) passed 116 end-to-end tests with two expected skips in desktop Chromium and iPad Mini emulation. Physical iPad keyboard and IME verification is tracked in [issue #17](https://github.com/essarebano/essarebano.github.io/issues/17).

## 🌱 Always evolving

This project is never truly finished. It reflects my curiosity, interests, and growth as a software engineer.

Some ideas will work. Others won't. That's part of the process.

## 📜 Copyright

Copyright © 2026 Essa Rebano. All rights reserved.

This repository is publicly available for portfolio demonstration and professional evaluation. No additional permission is granted to reproduce, reuse, redistribute, or commercially exploit original project materials without prior written consent, except as permitted by applicable law and GitHub's Terms of Service.

Third-party dependencies and assets remain subject to their respective licenses.

---

Designed, developed, and maintained by [Essa Rebano](https://github.com/essarebano).

**Why? Because I can. ✌️**
