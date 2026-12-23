# Portfolio content review

[Issue #8](https://github.com/essarebano/essarebano.github.io/issues/8) stays open with the `needs-content` label. The current name, role and GitHub link come from the existing Terminal. Portfolio OS is a working example from this repository. The case study, skills, work history and CV still need Essa’s approval. All of this text is reserved and sits outside the [MIT License](../../NOTICE.md#what-stays-reserved).

## Editing

Edit [content/portfolio.md](../../content/portfolio.md). Keep one H1 name and one of each named H2 section. Use plain paragraphs. The parser rejects missing, empty, duplicate and unknown H2 sections. Other headings inside a section can become visible text. Review every line as publishable copy. React escapes the text. Keep drafts and personal data out of the public repository. All sections are public, including the temporary copy.

| Source | Visitors see it in |
| --- | --- |
| Name, Role, Skills | Profile & CV, `/about/`, `whoami` and `skills` |
| Experience | Profile & CV, `/about/`, `/experience/` and `experience` |
| CV | Profile & CV, `/about/` and `/resume/` |
| Project, Overview, Case study | Project explorer, `/projects/`, `/projects/portfolio-os/` and the `projects` summary |

The name and role also build each page’s description and link preview in `apps/web/build/meta.ts`. Routes and links are code-owned in `apps/web/src/portfolio/Article.tsx`. The current project has a fixed slug. Adding another project will need its own validated identifier, title, slug, publication status and technologies. No guest Markdown or MDX is evaluated.

## Owner checklist

- Supply public skills examples, roles and dates. Confirm wording, links, asset rights and what can be attributed to Essa.
- Approve a case study covering the problem, contribution, decision and a reproducible demo.
- Review a redacted PDF including its metadata. Only after approval add the file under `apps/web/public/`, link the actual file in the article and replace the temporary CV assertion with checks for a valid download.
- Run `pnpm verify`. Check direct links without JavaScript and both Terminal entry points. After an approved deployment verify HTTPS links and the PDF from a fresh device. Record the SHA and evidence on #8 before closing it.
