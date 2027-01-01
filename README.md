# 🖥️ Essa Rebano’s portfolio

> A personal portfolio. An engineering playground. An ongoing experiment.

**[🌐 Explore it live](https://essarebano.github.io/)** · [👋 Profile](https://essarebano.github.io/about/) · [📁 Projects](https://essarebano.github.io/projects/) · [⌨️ Terminal](https://essarebano.github.io/terminal.html) · [🧩 Components](https://essarebano.github.io/storybook/)

[![Build](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/essarebano/essarebano.github.io/actions/workflows/check.yml)
[![Version](https://img.shields.io/github/package-json/v/essarebano/essarebano.github.io?filename=package.json&label=version)](package.json)
[![Code license: MIT](https://img.shields.io/badge/code%20license-MIT-blue)](#-license)
![Status: in development](https://img.shields.io/badge/status-in%20development-yellow)

[![A pixel-art home office in 3D on a bright morning. Two monitors show a website and code, the TV plays the news, and Hammy, a round tricolor hamster, sleeps on his back on the chair. The top corner reads Essa, Software Engineer. Buttons at the bottom open the profile, the projects or the computer.](docs/portfolio-os/evidence/readme/office.webp)](https://essarebano.github.io/)

Hi, I’m Essa, a software engineer. This is my portfolio, built as a place you can walk into. Start in the office, switch on the computer and you land on a working desktop with windows, apps and a terminal that talks back.

**In a hurry?** [Profile](https://essarebano.github.io/about/) and [Projects](https://essarebano.github.io/projects/) are plain, fast pages that work without JavaScript. Find Essa on [LinkedIn](https://www.linkedin.com/in/essarebano/) or request a CV by email.

## 💡 Why

Why build another traditional portfolio when I can build something I would enjoy exploring?

What began as an interactive terminal is growing into Portfolio OS, a small computer in the browser. It gives me room to explore architecture, interaction design, retro computing and simulation, and to turn curiosity into something tangible.

## ✨ What’s inside

<table>
  <tr>
    <td width="50%"><img src="docs/portfolio-os/evidence/readme/desktop.webp" alt="The desktop on a sunny morning. Seven app icons and a card that says Start here sit over a pixel-art view of Makati with towers, a busy avenue, a train station and a park." /></td>
    <td width="50%"><img src="docs/portfolio-os/evidence/readme/windows.webp" alt="Three tiled windows in the dark theme: Projects with a tag for each technology, Terminal showing a file tree, and Architecture explaining how the desktop works." /></td>
  </tr>
  <tr>
    <td><strong>A living wallpaper.</strong> A miniature Makati runs through a whole day in five minutes, with passing cloud shadows, traffic, floods and street events.</td>
    <td><strong>Real windows.</strong> Drag, resize, minimize, maximize or tile them, by pointer or keyboard. The theme follows the time of day, or you choose one.</td>
  </tr>
  <tr>
    <td><img src="docs/portfolio-os/evidence/readme/terminal.webp" alt="The Terminal with a text globe that spells ESSA, a file tree, and an answer to the question What is this built with?" /></td>
    <td align="center"><img src="docs/portfolio-os/evidence/readme/phone-desktop.webp" width="45%" alt="The desktop launcher on a phone-size screen, with a Start here card above the app icons, over the Makati wallpaper." /> <img src="docs/portfolio-os/evidence/readme/phone-terminal.webp" width="45%" alt="The Terminal on a phone-size screen, with Tab and arrow keys in a strip at the bottom." /></td>
  </tr>
  <tr>
    <td><strong>A terminal that talks.</strong> Run commands, ask a question or play a game. Replies come from local rules, not an AI service.</td>
    <td><strong>Made for phones too.</strong> Apps open full screen, and Home or Back returns to the launcher.</td>
  </tr>
</table>

### Meet Hammy

<p><img src="docs/portfolio-os/evidence/readme/hammy.webp" width="560" alt="Four views of the office: Hammy asleep on his back on the chair, watching TV, padding across the rug in the evening, and sunbathing by the window with his eyes closed." /></p>

Hammy is the round, rosy-cheeked hamster who runs the office. He sleeps through the morning, watches TV in the afternoon and does laps on all fours in the evening. His shoulders reach with his front paws and his haunches push him forward. Watch him follow a scent across the rug, pack both cheeks and carry the seeds to his hiding spot. He returns to dig them up on his next lap. After a scratch in the afternoon he stretches out flat for a break. Tap him for a scratch or drag him to an object in 2D or 3D. Drop him on the keyboard to see him work, or take him to the robot for orders. In **Room settings**, choose **Call Hammy** to see his nose twitch, **Give seeds** to watch him fill both cheeks, or **Sunbathe** to watch him relax by the window.

In Storybook, open **Hammy → The hamster → Stride by stride** to compare the same step in 3D and 2D. **Office → The room → Sunbath** shows Hammy in the light from the window.

### Things to try

- **In the office**, turn the room around to find the hobby cabinet, tap the window to change the time of day, push Hammy’s chair or turn on the PS4 and double-tap it to [race with Hammy in Skyway HEX](docs/portfolio-os/OFFICE.md#the-racing-game). You can also [go straight to the race](https://essarebano.github.io/race.html). Outmaneuver a rival on each 15 km leg through rice fields, church towns, beaches and mountain roads. Earn 100 bonus points at each landmark. Switch on the car radio to hear After Hours.
- **On the desktop**, press Ctrl or Cmd+K to reach any app, window, theme, layout or document. Open Settings to change the hour, start an event or flood the avenue outside.
- **In Terminal**, run `help`, ask “What is this built with?” or “Does Essa know React?”, or choose **Browse projects** and follow the files.
- **In Architecture**, read the decisions and diagrams behind the site.

Each part has its own guide: the [office](docs/portfolio-os/OFFICE.md), [desktop](docs/portfolio-os/DESIGN.md), [wallpaper](docs/portfolio-os/WALLPAPER.md) and [Terminal](docs/portfolio-os/TERMINAL.md).

## 🔎 Engineering highlights

- **No backend, accounts or analytics.** Settings and guest files stay in the visitor’s browser.
- **One source for content.** A Markdown file feeds the desktop apps, the Terminal and the static pages.
- **Boundaries that hold.** Lint rules keep window logic, files and the shell free of React and of the web app.
- **Accessibility from the start.** Windows, menus and games work with a keyboard, and reduced motion is respected throughout. The target is WCAG 2.2 AA. An automated scan checks every page, and a full audit is still to come.
- **One site for every screen.** Layouts follow the size and input, from a small phone to a 4K TV, and the scenes measure their own speed instead of guessing it from the device. See [device support](docs/portfolio-os/DEVICES.md).
- **Budgets in tests.** The desktop starts within 200 KiB of compressed JavaScript, and the 3D wallpaper loads later.
- **Links that open one app.** For example, [this one](https://essarebano.github.io/desktop.html#app=architecture&doc=0004) opens a single decision record.
- **Careful releases.** Every merge is tested and saved, then waits for approval. Any saved build can be restored.

## 🤖 Built with AI

I built this project with AI tools. The code, artwork, music, sounds and documentation were generated with AI under my guidance. Every change passes automated tests before it is released.

The site itself runs no AI. The Terminal, and Hammy once you find him there, answer from written rules in your browser.

## 🏗️ Architecture

One pnpm workspace builds one static site. React draws the desktop, and four small packages hold the logic and shared controls.

```mermaid
flowchart LR
  subgraph Site[The site, in apps/web]
    Office[Office] --> Desktop[Desktop]
    Desktop --> Apps[Apps]
    Desktop --> Terminal[Terminal]
    Desktop --> Wallpaper[Live wallpaper]
    Pages[Static pages]
  end
  subgraph Packages[Workspace packages]
    Runtime[runtime: windows and tiling]
    UI[ui: shared controls]
    Shell[shell: commands and parser]
    Files[filesystem: guest files]
  end
  Markdown[content/portfolio.md] --> Pages
  Markdown --> Apps
  Markdown --> Terminal
  Desktop --> Runtime
  Desktop --> UI
  Terminal --> Shell
  Terminal --> Files
```

**Stack:** React, TypeScript, Vite, three.js, Zustand and Tailwind CSS, with Storybook, Playwright and GitHub Actions around them.

The [architecture guide](docs/portfolio-os/ARCHITECTURE.md) maps the code and data flow. The [decision records](docs/decisions/) explain the choices.

## 🚀 Quick start

You need the Node version in `.node-version`, the pnpm version in `package.json`, Git and Python 3.11 or later.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium
pnpm start
```

| I want to | Command |
| --- | --- |
| Work on shared controls, or browse all 2D and 3D art | `pnpm storybook` |
| Check formatting, lint, types and unit tests | `pnpm check` |
| Test one part in the browser | `pnpm test tests/e2e/terminal.spec.ts` |
| Run everything before review | `pnpm verify` |
| Inspect the production site and Storybook | `pnpm build`, then `pnpm preview` |

The office is at `/`, the desktop at `/desktop.html`, the race at `/race.html` and the standalone Terminal at `/terminal.html`. Next, read the [workflow guide](docs/WORKFLOW.md) or find a document in the [documentation map](docs/README.md). Coding agents start with [AGENTS.md](AGENTS.md).

## 🗺️ Status

The live site is version 0.2.0. Version 1.0 is the goal: a desktop with nine apps.

| State | Work |
| --- | --- |
| ✅ Working | Office, desktop and phone sessions, tiling, Terminal, virtual files, architecture viewer and live wallpaper |
| ✍️ Content review | [Portfolio content](https://github.com/essarebano/essarebano.github.io/issues/8) |
| 📋 Planned | [Shell pipes and scripts](https://github.com/essarebano/essarebano.github.io/issues/13), [System monitor](https://github.com/essarebano/essarebano.github.io/issues/14), [an interactive simulation](https://github.com/essarebano/essarebano.github.io/issues/16) and [checks on real devices](https://github.com/essarebano/essarebano.github.io/issues/17) |

See the [roadmap](docs/portfolio-os/ROADMAP.md), the [changelog](CHANGELOG.md) and [open issues](https://github.com/essarebano/essarebano.github.io/issues).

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

This project is never truly finished. It reflects my curiosity, interests, and growth as a software engineer. Some ideas will work. Others won’t. That’s part of the process.

## 📜 License

The original source code is under the [MIT License](LICENSE). These are **not** covered by it:

- **Personal content.** Essa Rebano’s name, bio, CV, portfolio text, personal artwork and screenshots.
- **Designs and writing.** Hammy, the look of the office, wallpaper, icons and Terminal art, the music and sounds, and the documentation. You may reuse the code around them with your own designs.
- **Third-party work.** Libraries, fonts and brand names keep their own terms.

As far as the law gives Essa rights in them, personal content, designs and writing are © 2026 Essa Rebano, all rights reserved. [NOTICE.md](NOTICE.md) lists the files, owners and licenses.

## 🔒 Privacy

The site has no accounts, analytics or cookies of its own. Your settings and guest files stay in your browser. The desktop remembers recognized commands. Standalone Terminal clears its history on reload. GitHub Pages hosts the site and [logs visitors’ IP addresses](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) for security.

---

Designed, developed, and maintained by [Essa Rebano](https://github.com/essarebano).

**Why? Because I can. ✌️**
