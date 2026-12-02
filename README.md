🖥️ Portfolio

A personal portfolio. An engineering playground. An ongoing experiment.

An interactive, browser-based portfolio exploring software engineering, interface design, and simulated computing environments.

🌐 Live demo · 📋 Issues · 🔀 Pull requests

⸻

📖 Table of contents

* Overview
* Features
* Technology stack
* Architecture
* Getting started
* Development roadmap
* Engineering principles
* Deployment
* Project management
* About

⸻

👋 Overview

The idea

Why build another traditional portfolio when I can build something I would enjoy exploring?

This project began as an interactive terminal and is gradually evolving into a desktop-inspired computing environment.

The purpose

A space where professional work, technical experiments, interactive experiences, and curiosity come together.

The project is intended to explore:

* Software architecture and application design
* Human-computer interaction
* Browser-based computing environments
* Interactive simulations and experiments
* Sustainable engineering practices

✨ Features

Current implementation

The current terminal experience provides:

* Interactive command execution
* Command history and autocomplete
* Case-insensitive commands
* ASCII welcome banner
* Keyboard and touch interaction
* Automated static site deployment

Terminal commands

Command	Description
help	List available commands
whoami	Display profile information
projects	Explore projects¹
skills	View technical skills¹
experience	Explore professional experience¹
github	Display GitHub profile link
banner	Display the welcome banner
clear	Clear terminal output

¹ Professional portfolio content is currently represented by placeholders.

Keyboard shortcuts

Shortcut	Action
↑ / ↓	Navigate command history
Tab	Complete an unambiguous command
Enter	Execute command

🛠️ Technology stack

Current stack

Category	Technology
UI framework	React
Programming language	JavaScript
Styling	CSS
Build tooling	Vite
Runtime	Node.js 24
Package management	npm
CI/CD	GitHub Actions
Hosting	GitHub Pages

Planned stack

Category	Technology
Programming language	TypeScript
Package management	pnpm
Repository structure	pnpm workspaces
State management	Zustand

The planned stack will be introduced incrementally as part of the workspace and architecture migration.

🏗️ Architecture

Current implementation

The existing application is a client-side React application that simulates terminal interactions and is distributed as a static website.

Architectural direction

The proposed Portfolio OS introduces a modular, browser-based application runtime with shared system capabilities.

The architecture will explore:

* Application lifecycle management
* Window management
* Virtual filesystem
* Restricted shell execution
* Process management
* Task scheduling
* Inter-process communication
* Local preference persistence

See the architecture specification proposal for implementation details and architectural decisions.

🚀 Getting started

Prerequisites

* Node.js 24
* npm

The project will migrate to pnpm during the workspace foundation milestone.

Installation

Clone the repository:

git clone https://github.com/essarebano/essarebano.github.io.git
cd essarebano.github.io

Install dependencies:

npm ci --ignore-scripts

Start the development server:

npm start

Available scripts

Command	Description
npm start	Start the development server
npm run build	Build production assets
npm run preview	Preview the production build

Upcoming pnpm workflow

The following workflow is proposed after the package manager migration:

pnpm install --frozen-lockfile
pnpm dev

Production assets are generated in dist/.

🗺️ Development roadmap

The project follows incremental, milestone-based development.

Version	Milestone	Status
0.2.0	Terminal baseline	✅ Existing
0.3	Workspace and architecture foundation	📋 Planned
0.4	Desktop environment and professional portfolio	📋 Planned
0.5	Virtual filesystem and text editor	📋 Planned
0.6	Restricted shell and execution engine	📋 Planned
0.7	Process management and system monitor	📋 Planned
0.8	Window tiling and advanced settings	📋 Planned
0.9	Architecture explorer and simulation	📋 Planned
1.0	Stable Portfolio OS release	🎯 Target

Milestones represent implementation goals rather than fixed release dates.

Track progress through GitHub Issues.

🧭 Engineering principles

Principle	Approach
Simplicity	Avoid unnecessary abstractions and dependencies
Maintainability	Favor clear, modular, understandable code
Accessibility	Consider keyboard, touch, and assistive technologies
Reliability	Prefer predictable and verifiable behavior
Performance	Measure before optimizing
Privacy	Minimize unnecessary data collection
Delivery	Build incrementally with reviewable changes
Curiosity	Experiment, learn, and document decisions

📦 Deployment

Continuous integration

GitHub Actions currently performs:

* Dependency installation
* Dependency security auditing
* Production build validation

Continuous deployment

Validated builds from the main branch are automatically deployed to GitHub Pages through the existing workflow.

Future releases will introduce explicit production approval and recovery procedures.

Environments

Environment	Location
Development	Local Vite server
Production	essarebano.github.io

📋 Project management

Development is organized through GitHub.

Resource	Purpose
GitHub Projects	Planning and progress tracking
GitHub Issues	Features, bugs, and requirements
GitHub Pull Requests	Implementation and review
Architecture documentation	Specifications and technical decisions
GitHub Releases	Published version history, once established

🌱 About

This project is a reflection of my curiosity, interests, and growth as a software engineer.

Some ideas will work. Others won’t. That’s part of the process.

Designed, developed, and maintained by Essa Rebano.

⸻

Why? Because I can. ✌️
