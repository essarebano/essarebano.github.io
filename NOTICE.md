# License scope and third-party notices

This repository holds code, designs, personal content and references to other people’s work. They don’t share one license. This page says which terms apply to what.

| Material | Terms |
| --- | --- |
| Original source code | [MIT License](LICENSE) |
| Name, bio, CV, portfolio text, personal artwork and screenshots | All rights reserved |
| Hammy, the office, wallpaper, icon and Terminal designs, music and sounds | All rights reserved, even where code draws or plays them |
| Written documentation and diagrams | All rights reserved |
| Other brands and product names | Belong to their owners |
| Bundled libraries and fonts | Their own licenses |

## Made with AI tools

Essa Rebano built this project with AI tools. The code, artwork, characters, music, sounds and documentation were generated with AI under Essa’s guidance. The third-party software, fonts and map data listed below were not.

The rules on copyright in AI-generated work differ between countries and are still changing. The license and the reservations on this page apply as far as the law gives Essa rights in the material.

## What the MIT License covers

The MIT License covers the original source code written for this project. That means the application, workspace packages, build and release scripts, tests, styles and configuration. You may use, change and share it if you keep the copyright and license notice.

The sections below are exceptions. They apply even where the material sits inside a source file, or where a file header or tool reports MIT for the whole project.

## What stays reserved

Copyright © 2026 Essa Rebano. All rights reserved. The MIT License does not cover:

- Essa Rebano’s name, likeness, biography, work history and CV, wherever they appear.
- The portfolio text and pictures in [content/](content/), and the pages and files generated from it.
- Artwork files: [clouds.svg](apps/web/src/office/clouds.svg), [coast.svg](apps/web/src/desktop/coast.svg), the [still pictures](apps/web/src/desktop/still/) of the wallpaper, the share image [preview.jpg](apps/web/public/preview.jpg), the logo and icons [favicon.svg](apps/web/public/favicon.svg), [favicon.ico](apps/web/public/favicon.ico) and [apple-touch-icon.png](apps/web/public/apple-touch-icon.png), and Hammy’s [sprite sheet](apps/web/src/office/hamster/sheet.png) and [portrait](apps/web/src/office/hamster/portrait.png).
- The designs that code draws or plays, listed in the next section.
- Written documentation: every Markdown file in this repository, and the diagrams in [docs/portfolio-os/diagrams/](docs/portfolio-os/diagrams/). The words “associated documentation files” in the MIT License do not extend to them.
- Screenshots and recordings under [docs/portfolio-os/evidence/](docs/portfolio-os/evidence/).

If you build your own site from this code, replace these with your own material. Ask Essa before reusing them.

### Designs made by code

Much of the artwork, and all of the music and sound, has no image or audio file, because code makes it. The design stays reserved: how the thing looks or sounds, including its shapes, layout, colors and melody. The general code around it is under the MIT License, such as cameras, drawing helpers, timing, input and state. You may reuse that code to show your own designs.

Some files hold both. There, the reserved parts are the coordinates, shapes, poses, colors, notes and written lines that make up a design. If you can’t separate them from the code around them, treat that part as reserved.

| Design | Where it is |
| --- | --- |
| Hammy, the office hamster: his look, poses, routine, squeaks and replies, and everything Terminal says | [apps/web/src/office/hamster/](apps/web/src/office/hamster/), [audio.js](apps/web/src/office/audio.js), [hamster-art.ts](apps/web/src/terminal/hamster-art.ts), [voice.ts](apps/web/src/terminal/voice.ts), [dialogue.ts](apps/web/src/terminal/dialogue.ts) and [chat.ts](apps/web/src/terminal/chat.ts) |
| The office room and its furniture, the books, cards and games in its cabinet, TV programs, lettering and the sweet potato on the startup screen | [apps/web/src/office/](apps/web/src/office/), including `solid/`, and [index.html](apps/web/index.html) |
| “After Hours” and the office sounds | [apps/web/src/office/audio.js](apps/web/src/office/audio.js) |
| The Makati wallpaper, its buildings, people, vehicles, weather and events | [apps/web/src/desktop/wallpaper/](apps/web/src/desktop/wallpaper/) |
| Desktop and office icons | [packages/ui/src/Icon.tsx](packages/ui/src/Icon.tsx) and [apps/web/src/office/icons.js](apps/web/src/office/icons.js) |
| Terminal globe, hands and ASCII art | [globe.ts](apps/web/src/terminal/globe.ts), [hands-art.ts](apps/web/src/terminal/hands-art.ts) and [art.ts](apps/web/src/terminal/art.ts) |

Brands and map data that appear in these designs still belong to their own sources, as described below.

Hammy is an original character made for this project. He has no connection to any other character with a similar name.

## Other names and brands

The office draws or names a Steam Deck (Valve), a PS4 (Sony) and a Mac mini (Apple). The books, cards, games and creatures in the hobby cabinet are made up for this room. The gradient wallpaper refers to a Pantone color. Links and labels mention GitHub. The city wallpaper is a miniature inspired by Makati, not a map. It shows an MRT station sign and, during roadworks, a DPWH sign. DPWH is the Philippine Department of Public Works and Highways.

The skills and project tags show the [logos](apps/web/public/logos/) of the tools and services that Essa has worked with. The profile also shows the GitHub and LinkedIn logos beside links to them.

These names, logos and product designs belong to their owners. They are used to describe what is shown. No affiliation or endorsement is implied, and this project grants no rights in them.

Terminal’s Dracula, Nord and Gruvbox themes are named after the community color schemes that inspired them.

## Third-party software and fonts

These ship in the published site. Each license text is served with it.

| Component | Used by | License | Text |
| --- | --- | --- | --- |
| React, React DOM and Scheduler | Desktop, Terminal and Storybook | MIT | [react.txt](apps/web/public/licenses/react.txt) |
| Zustand | Window state | MIT | [zustand.txt](apps/web/public/licenses/zustand.txt) |
| three.js | 3D office and wallpaper | MIT | [three.txt](apps/web/public/licenses/three.txt) |
| Tailwind CSS | Generated styles | MIT | [tailwindcss.txt](apps/web/public/licenses/tailwindcss.txt) |
| Jersey 10, as a smaller subset | Titles and labels | OFL 1.1 | [jersey-10.txt](apps/web/public/licenses/jersey-10.txt) |
| Fira Code | Terminal type | OFL 1.1 | [Fira-Code-LICENSE.txt](apps/web/public/fonts/Fira-Code-LICENSE.txt) |
| [Tool logos](apps/web/public/logos/) from SVG Logos and Simple Icons | Skills, project tags and profile links | CC0 1.0 for the drawings. The logos are trademarks of their owners. | [logos.txt](apps/web/public/licenses/logos.txt) |
| AngularJS logo from Devicon | Skills | MIT for the drawing. The logo is a trademark of its owner. | [devicon.txt](apps/web/public/licenses/devicon.txt) |
| Storybook | Component catalog | MIT | [storybook.txt](apps/web/public/licenses/storybook.txt) |
| Nunito Sans | Storybook’s own interface | OFL 1.1 | [nunito-sans.txt](apps/web/public/licenses/nunito-sans.txt) |
| React Aria and React Stately | Storybook’s own interface | Apache 2.0 | [react-aria.txt](apps/web/public/licenses/react-aria.txt) |

The Storybook build bundles further libraries of its own. Many carry their notices inside the generated files, and this table does not list them all. If you find one missing, please open an issue.

Terminal’s globe uses [Natural Earth](https://www.naturalearthdata.com) 1:110m land data, which is in the public domain.

The planning templates, scripts and skills in [.specify/](.specify/) and [.claude/skills/](.claude/skills/) come from GitHub’s [Spec Kit](https://github.com/github/spec-kit), under its own [MIT License](.specify/LICENSE). They don’t ship in the site. The [constitution](.specify/memory/constitution.md) was written for this project.

Tools used only to build and test the project are listed in the [lockfile](pnpm-lock.yaml) and keep their own licenses.

## Keeping this page current

When you add a shipped library or font, copy its license file into `apps/web/public/licenses/` and add a row above. When you add an image, a character, a sound or a brand, say here who owns it. Don’t add work that belongs to someone else, including fan art or AI output that copies it.
