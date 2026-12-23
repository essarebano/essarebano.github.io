# License scope and third-party notices

This repository holds code, personal content and references to other people’s work. They don’t share one license. This page says which terms apply to what.

| Material | Terms |
| --- | --- |
| Original source code | [MIT License](LICENSE) |
| Name, bio, CV, portfolio text, personal artwork and screenshots | All rights reserved |
| Office, wallpaper, icon and Terminal designs, and the music | All rights reserved, even where code draws or plays them |
| Written documentation and diagrams | All rights reserved |
| Dedenne | Not licensed by this project |
| Other brands and product names | Belong to their owners |
| Bundled libraries and fonts | Their own licenses |

## What the MIT License covers

The MIT License covers the original source code written for this project. That means the application, workspace packages, build and release scripts, tests, styles and configuration. You may use, change and share it if you keep the copyright and license notice.

The sections below are exceptions. They apply even where the material sits inside a source file, or where a `package.json` says `"license": "MIT"`.

## What stays reserved

Copyright © 2026 Essa Rebano. All rights reserved. The MIT License does not cover:

- Essa Rebano’s name, likeness, biography, work history and CV, wherever they appear.
- The portfolio text in [content/](content/), and the pages and files generated from it.
- Personal artwork and image files: [clouds.svg](apps/web/src/office/clouds.svg), [hills.svg](apps/web/src/office/hills.svg) and [favicon.ico](apps/web/public/favicon.ico).
- The designs that code draws or plays, listed in the next section.
- Written documentation: every Markdown file in this repository, and the diagrams in [docs/portfolio-os/diagrams/](docs/portfolio-os/diagrams/). The words “associated documentation files” in the MIT License do not extend to them.
- Screenshots and recordings under [docs/portfolio-os/evidence/](docs/portfolio-os/evidence/).

If you build your own site from this code, replace these with your own material. Ask Essa before reusing them.

### Designs made by code

Some artwork and music has no image or audio file, because code makes it. The design stays reserved: how the thing looks or sounds, including its shapes, layout, colors and melody. The general code around it is under the MIT License, such as cameras, drawing helpers, timing, input and state. You may reuse that code to show your own designs.

| Design | Where it is |
| --- | --- |
| The office room, its objects, TV programs and lettering | [apps/web/src/office/](apps/web/src/office/), including `solid/` |
| “After Hours” and the office sounds | [apps/web/src/office/audio.js](apps/web/src/office/audio.js) |
| The Makati wallpaper, its buildings, people, vehicles and events | [apps/web/src/desktop/wallpaper/](apps/web/src/desktop/wallpaper/) |
| Desktop and office icons | [packages/ui/src/Icon.tsx](packages/ui/src/Icon.tsx) and [apps/web/src/office/icons.js](apps/web/src/office/icons.js) |
| Terminal globe, hands and ASCII art | [globe.ts](apps/web/src/terminal/globe.ts), [hands-art.ts](apps/web/src/terminal/hands-art.ts) and [art.ts](apps/web/src/terminal/art.ts) |

Brands, characters and map data that appear in these designs still belong to their own sources, as described below.

## Dedenne

Dedenne is a Pokémon character. Pokémon and its characters belong to Nintendo, Creatures Inc. and GAME FREAK inc.

The plush in the office and the companion in Terminal are unofficial fan depictions. This project is not affiliated with, sponsored by or endorsed by those companies or The Pokémon Company. The project does not license the character, its name or its likeness to anyone, and the MIT License does not cover them. Remove or replace Dedenne if you reuse this code.

These files depict the character or speak as it:

| Path | What it holds |
| --- | --- |
| [apps/web/src/office/dedenne/](apps/web/src/office/dedenne/) | Plush model, moods and the rendered sprite sheet |
| [apps/web/src/office/dedenne.webp](apps/web/src/office/dedenne.webp) | Picture on the sign-in card |
| [apps/web/src/office/solid/plush.js](apps/web/src/office/solid/plush.js) | 3D plush |
| [scripts/render-dedenne.mjs](scripts/render-dedenne.mjs) | Sprite sheet renderer |
| [apps/web/src/terminal/dedenne-art.ts](apps/web/src/terminal/dedenne-art.ts) and [Dedenne.tsx](apps/web/src/terminal/Dedenne.tsx) | Text portrait |
| [apps/web/src/terminal/dialogue.ts](apps/web/src/terminal/dialogue.ts) and [chat.ts](apps/web/src/terminal/chat.ts) | Companion replies, mixed with ordinary Terminal replies |

Other source files only place, animate, voice or mention Dedenne. The same exclusion applies to the character there.

The character also appears in screenshots and recordings in the `dedenne`, `office`, `readme`, `tablet` and `terminal` folders under [evidence](docs/portfolio-os/evidence/).

## Other names and brands

The office draws or names a Steam Deck (Valve), a PS4 (Sony) and a Mac mini (Apple). The gradient wallpaper refers to a Pantone color. Links and labels mention GitHub. The city wallpaper is a miniature inspired by Makati, not a map. It shows an MRT station sign and, during roadworks, a DPWH sign. DPWH is the Philippine Department of Public Works and Highways.

These names and product designs belong to their owners. They are used to describe what is shown. No affiliation or endorsement is implied, and this project grants no rights in them.

Terminal’s Dracula, Nord and Gruvbox themes are named after the community color schemes that inspired them.

## Third-party software and fonts

These ship in the published site. Each license text is served with it.

| Component | Used by | License | Text |
| --- | --- | --- | --- |
| React, React DOM and Scheduler | Desktop, Terminal and Storybook | MIT | [react.txt](apps/web/public/licenses/react.txt) |
| Zustand | Window state | MIT | [zustand.txt](apps/web/public/licenses/zustand.txt) |
| three.js | 3D office and wallpaper | MIT | [three.txt](apps/web/public/licenses/three.txt) |
| Tailwind CSS | Generated styles | MIT | [tailwindcss.txt](apps/web/public/licenses/tailwindcss.txt) |
| Jersey 10 | Office lettering | OFL 1.1 | [jersey-10.txt](apps/web/public/licenses/jersey-10.txt) |
| Pixelify Sans | Office lettering | OFL 1.1 | [pixelify-sans.txt](apps/web/public/licenses/pixelify-sans.txt) |
| Fira Code | Terminal type | OFL 1.1 | [Fira-Code-LICENSE.txt](apps/web/public/fonts/Fira-Code-LICENSE.txt) |
| Storybook | Component catalog | MIT | [storybook.txt](apps/web/public/licenses/storybook.txt) |
| Nunito Sans | Storybook’s own interface | OFL 1.1 | [nunito-sans.txt](apps/web/public/licenses/nunito-sans.txt) |

The Storybook build bundles further libraries of its own. Some carry their notices inside the generated files. This table does not list them all.

Terminal’s globe uses [Natural Earth](https://www.naturalearthdata.com) 1:110m land data, which is in the public domain.

Tools used only to build and test the project are listed in the [lockfile](pnpm-lock.yaml) and keep their own licenses.

## Keeping this page current

When you add a shipped library or font, copy its license file into `apps/web/public/licenses/` and add a row above. When you add an image, a character or a brand, say here who owns it.
