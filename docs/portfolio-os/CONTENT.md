# Portfolio content review

[Issue #8](https://github.com/essarebano/essarebano.github.io/issues/8) stays open with the `needs-content` label. The current name, role and GitHub link come from the existing Terminal. Portfolio OS is a working example from this repository. The skills come from Essa’s two CVs and answers given on 28 December 2026. Essa chose to name no employer, client or work date here, and to share the CV by email. The first case study still needs Essa’s text. See [ADR 0012](../decisions/0012-simple-profile.md). All of this text is reserved and sits outside the [MIT License](../../NOTICE.md#what-stays-reserved).

## Editing

Edit [content/portfolio.md](../../content/portfolio.md). It holds one `# ` name and five sections: `## Role`, `## Skills`, `## Experience`, `## CV` and `## Projects`. Three more are optional: `## Intro` is the greeting on the profile, `## Contact` holds one `Email: ` line and `## Case studies` holds articles. Review every line as publishable copy, and keep drafts and personal data out of the public repository. Comments fail the build too, because they would be public.

Skills, Experience, CV and Case studies can each hold one plain sentence, or the entries below. Projects always holds entries. An entry starts with `### ` and its title. `Field: value` lines come next, each on one line. A blank line ends them.

```md
## Skills

<optional: one line above the main tools>

- <optional: a main tool that is also in a group below>

### <group>

<optional: one paragraph on how you used them>

- <skill>
- <skill>

## Experience

### <role>

Company: <company>
Start: <YYYY-MM>
End: <YYYY-MM or present>
Location: <optional>

- <what you did>
- <what changed because of it>

## CV

File: first-last-cv.pdf
Updated: <YYYY-MM>

## Projects

### <title>

Slug: <lowercase-words>
Summary: <one or two sentences on one line>
Source: <optional https address>
Demo: <optional https address>
Tools: <optional: names with commas between them>
Image: <optional name.webp>
Alt: <what the image shows>

<notes>

## Case studies

### <title>

Slug: <lowercase-words>
Summary: <one or two sentences on one line>
Tools: <optional: names with commas between them>

<the article>
```

- Jobs and projects appear in the order of the file, so put the newest first.
- The profile shows the main tools and folds the groups away. The logo of the first main tool also stands in the greeting where it is named. Without main tools, all groups show.
- The first sentence of a project’s `Summary` shows on the profile, so it has to stand alone.
- A tool shows its logo when its exact name is in `apps/web/src/portfolio/logos.ts`, and only its name otherwise. Put a new logo in `apps/web/public/logos/` and record its source in the [notices](../../NOTICE.md). Terminal prints the names only.
- The CV file sits in `content/` beside the text. The build publishes it at the root of the site and reads its size from the file.
- A project’s `Image` is a `.webp` file in `content/`, 16 by 9 and about 960 pixels wide. It needs an `Alt`. The build publishes it at the root of the site.
- A case study needs a title that no page or project has. It lives at `/case-studies/<slug>/`. The first one turns the sentence on the profile into cards and adds **Case studies** to the menu.
- Project notes and articles can hold paragraphs, `- ` bullets and `#### ` headings. The other entries hold only bullets. A bullet can continue on an indented line.
- The Portfolio OS project also gets a **Look under the hood** row, with its `Source` link, Architecture, Decisions and Storybook. The words “Open Architecture” in its summary become a link.
- Use an address for `Contact` that is meant to be public and can be replaced, such as an alias. It stays in the Git history after a change. Visitors see **Send me an email**, which starts an email with only that address filled in. The address isn’t shown, but anyone can read it in the link. Without the section, there is no button.
- Links go in `Source` and `Demo`. Bold, italics, strikethrough, code marks, tables, rules, footnotes, nested lists and links inside the text fail the build, because visitors would see the symbols.
- A project title can’t repeat another project’s or a page name such as Terminal, Desktop or Profile, whatever the case.
- A project page lives at `/projects/<slug>/`. Keep the slug of a published project. `portfolio-os` must stay, because Terminal and shared links use it.

The build stops at the first mistake and names the section, the entry and the field, for example `portfolio.md: Experience › <role> › End › This field is missing`. React escapes the text on every surface. No guest Markdown or MDX is evaluated.

| Source | Visitors see it in |
| --- | --- |
| Name, Role | Header of every static page, `/experience/`, `/resume/`, page descriptions and `whoami` |
| Intro | Top of the profile window and `/about/` |
| Contact | Top and end of the profile window and on `/about/`, on `/experience/` and `/resume/`, and in `contact` |
| Skills | The profile window, `/about/` and `skills`. Only `skills` prints the paragraph about each group. [Terminal](TERMINAL.md#conversation) checks tool names in questions against them |
| Case studies | The profile window, `/about/` and `/case-studies/<slug>/` |
| Experience | In full in the profile window, `/experience/` and `experience`. `/about/` lists roles, companies and dates |
| CV | A file shows in the profile window, on `/about/` and in the menu. `/resume/` and `resume` always answer |
| Projects | In full in the projects window and on `/projects/<slug>/`. `/projects/` and `projects` list titles and summaries |

`apps/web/build/content.ts` checks the file. `apps/web/src/portfolio/Entries.tsx` draws jobs, tools and the CV link for all three surfaces, and `Article.tsx` arranges them.

## Sample content

`tests/sample/` holds a fictional person with two jobs, two skill groups, a CV file, two projects and an article. Playwright builds it into `dist/sample/` and serves it on a port 1000 above the normal one. The published build has no setting that selects it, and a test searches the production files for its text. To look at it:

```sh
node apps/web/node_modules/vite/bin/vite.js apps/web --config tests/sample/vite.config.ts
```

## Search and shared links

`apps/web/build/meta.ts` holds descriptions, the preview image, icon links, `Person` structured data for `/` and `/about/`, and the generated `sitemap.xml` and `robots.txt`. Page titles follow `<Page> · Essa Rebano`: the three app pages set their own `<title>`, and portfolio pages use the names in `pageTitles` in `Article.tsx`.

`/experience/` and `/resume/` say how to ask, for shared links and Terminal. While their section is a plain sentence, the build keeps them out of the menu and the sitemap and marks them `noindex`. Adding entries publishes them.

`pnpm share-art` redraws the preview image and icons in `apps/web/public/`. After a release, paste a link into two apps and record the result on [#67](https://github.com/essarebano/essarebano.github.io/issues/67).

## Owner checklist

- Confirm wording, links, asset rights and what can be attributed to Essa.
- Approve a case study covering the problem, contribution, decision and a reproducible demo.
- Supply the LinkedIn address, then turn **LinkedIn, soon** in `Article.tsx` into a link.
- To publish a CV after all, review a redacted PDF including its metadata, add it to `content/` and fill in the CV fields.
- Update the tests that expect today’s sentences in `tests/content/content.test.mjs`, `portfolio.spec.ts`, `meta.spec.ts` and `terminal.spec.ts`.
- Run `pnpm verify`. Check direct links without JavaScript and both Terminal entry points. After an approved deployment verify HTTPS links and the PDF from a fresh device. Record the SHA and evidence on #8 before closing it.
