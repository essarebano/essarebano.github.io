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

### The Office

The homepage is a small room you can look around and rotate in 3D or 2D, with a desk on one side and a lounge on the other. The light, screens and TV follow your local time, and most objects respond to a tap. Double-click the main monitor or select **Start computer**, then choose **Continue as guest** to reach the desktop. No account is needed and sound starts off. The [office guide](docs/portfolio-os/OFFICE.md) covers every object and setting.

### The desktop

The launcher opens Profile, Projects, Terminal, Architecture, File explorer, Text editor and Settings. On an empty desktop, **Start here** leads to the profile or the projects in one click. The monitor in the menu bar opens About PortfolioOS, which also leads back to the office.

The live wallpaper shows a day in Makati in 3D or 2D pixel art, from sunrise to a busy evening, or a plain pastel gradient. Settings controls its style, time, weather and events.

Windows can be moved, resized, snapped to an edge or tiled. The taskbar brings an app forward or puts it away. On small screens, apps open full screen, and **Home** or browser Back returns to the launcher. **View** changes the theme and window layout. Settings can also reduce motion, or animate on a device that reduces it, and has **Reset this desktop…**.

Press Ctrl or Cmd+K, or choose **Commands**, to reach any app, window, setting or decision record. The address follows the app in front, so you can share a link such as [`/desktop.html#app=architecture&doc=0004`](https://essarebano.github.io/desktop.html#app=architecture&doc=0004).

Profile and Projects share [public preview content](content/portfolio.md) with Terminal and the static routes `/about/`, `/experience/`, `/projects/`, `/projects/portfolio-os/` and `/resume/`. They work without JavaScript. The [owner checklist](docs/portfolio-os/CONTENT.md) tracks the pending case study, career details and CV under [#8](https://github.com/essarebano/essarebano.github.io/issues/8).

In **Projects**, select **Try in Terminal** and press **Run** on the example. If you already have a draft, choose **Read project file** to keep it. Choose **How this file is read** for a source walkthrough, or **Back to project** to return. **Look under the hood** links the source, the architecture, the decisions and Storybook. The [direct project page](https://essarebano.github.io/projects/portfolio-os/) offers the same command for the standalone Terminal.

### The Terminal

Open **Terminal** and run `help`, ask “What is this built with?” or just say hello. It has path completion, suggestions from history, five themes, ASCII art and keys for touch screens. For a guided tour, choose **Browse projects** and follow the files. The [terminal guide](docs/portfolio-os/TERMINAL.md) lists the commands and covers the optional discovery, keyboard controls and local storage.

## 🚀 Quick start

You need the Node version in `.node-version`, the pnpm version in `package.json`, Git and Python 3.11 or later.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm hooks:install
pnpm start
```

| Address | Page |
| --- | --- |
| `/` | Office |
| `/desktop.html` | Desktop |
| `/terminal.html` | Standalone Terminal |
| `/about/`, `/projects/` | Pages that work without JavaScript |

| I want to | Command |
| --- | --- |
| Work on shared controls | `pnpm storybook` |
| Test the part I changed | `pnpm test tests/e2e/terminal.spec.ts` |
| Check formatting, lint, types and unit tests | `pnpm check` |
| Run everything before review | `pnpm verify` |
| Inspect the production site and Storybook | `pnpm build` then `pnpm preview` |

The [workflow guide](docs/WORKFLOW.md) covers a change from branch to merge. The [documentation map](docs/README.md) points to the right document for each task. Coding agents start with [AGENTS.md](AGENTS.md).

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

| Folder | Contents |
| --- | --- |
| `apps/web/src/` | One folder per surface: `office`, `desktop`, `terminal` and `portfolio`, plus browser storage in `adapters` |
| `packages/` | The four workspace packages below |
| `content/` | Public portfolio text |
| `tests/` | Browser tests in `e2e`, unit tests beside them by area |
| `docs/` | Guides, contracts and decision records |

| Package | Responsibility | Try it |
| --- | --- | --- |
| [Runtime](packages/runtime/src/windows.ts) | Window state and deterministic tiling | Tile Settings and Terminal, then return to floating. |
| [Filesystem](packages/filesystem/src/index.ts) | Revisioned guest files, permissions and quotas | Run `cat /portfolio/README.txt` in Terminal. |
| [Shell](packages/shell/src/index.ts) | Command catalog, typo matching and a separately tested parser | Run `help` in Terminal. Use `node --test tests/shell/parser.test.mjs` for quoting, pipes and redirects. Pipeline execution remains planned. |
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

## 📦 Delivery

The site is hosted on GitHub Pages and delivered by GitHub Actions.

1. A pull request runs the dependency audit, formatting, lint, type, unit and browser checks.
2. A merge to `main` repeats them and saves the tested build to [Releases](https://github.com/essarebano/essarebano.github.io/releases).
3. The release waits for one approval, publishes those files and checks the live pages.

Any saved build can be restored by its tag. See [releasing and rollback](docs/RELEASING.md) for the steps and the one-time approval setup, and the [changelog](CHANGELOG.md) for unreleased changes. Checks on a physical iPad are tracked in [#17](https://github.com/essarebano/essarebano.github.io/issues/17).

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
