import { demoSlug } from '../src/portfolio/demo.ts';

// Reads the small Markdown subset described in docs/portfolio-os/CONTENT.md.
// Anything that would reach visitors as a raw symbol fails the build instead.

export interface SkillGroup {
  title: string;
  /** How the tools below it were used */
  note?: string;
  skills: string[];
}
export interface Job {
  role: string;
  company: string;
  /** YYYY-MM */
  start: string;
  /** YYYY-MM or present */
  end: string;
  location?: string;
  highlights: string[];
}
export interface CvFile {
  file: string;
  /** YYYY-MM */
  updated: string;
  bytes: number;
}
export type Block =
  | { kind: 'heading' | 'text'; text: string }
  | { kind: 'list'; items: string[] };
export interface Project {
  slug: string;
  title: string;
  summary: string;
  source?: string;
  demo?: string;
  /** A picture beside portfolio.md, 16 by 9 */
  image?: { file: string; alt: string };
  /** What it was built with */
  tools: string[];
  notes: Block[];
}
/** An article about one piece of work */
export interface CaseStudy {
  slug: string;
  title: string;
  summary: string;
  tools: string[];
  body: Block[];
}
/** A string is a plain note that the section is still on its way. */
export interface Content {
  name: string;
  Role: string;
  /** Greets visitors on the profile. The role stands there without one. */
  intro?: string;
  /** A line above the main tools */
  skillsIntro?: string;
  /** The tools to show first. The groups hold them too. */
  mainSkills: string[];
  /** An address that is meant to be public. Nothing shows without one. */
  email?: string;
  Skills: string | SkillGroup[];
  Experience: string | Job[];
  CV: string | CvFile;
  caseStudies?: string | CaseStudy[];
  Projects: Project[];
}

type Where = readonly string[];
function fail(where: Where, problem: string): never {
  throw new Error('portfolio.md: ' + [...where, problem].join(' › '));
}

const symbols: [RegExp, string][] = [
  [/^#{1,6}(\s|$)/, 'a heading at this level'],
  [
    /^(>|\+\s|\d+[.)]\s|\||={3,}$|-{3,}$|\*{3,}$|(_\s*){3,}$|:?-+:?(\s*\|\s*:?-+:?)+$)/,
    'a quote, table or rule',
  ],
  [/^[-*](\s|$)/, 'a rule, or an empty or nested bullet'],
  [/~~/, 'strikethrough or code marks'],
  [/\[\^[^\]]+\]/, 'a footnote'],
  [/<!--/, 'a comment, which would be public'],
  [/`/, 'code marks'],
  [/^\[[ xX]\]\s/, 'a checkbox'],
  [/\[[^\]]*\][([]|^\[[^\]]+\]:|<https?:/, 'a Markdown link'],
  [
    /\*\*|__|(^|[\s(“"])([*_])(?=[^\s.])[^*_]*[^\s*_]\2(?=$|[\s.,;:!?)”"])/,
    'bold or italic marks',
  ],
  // Inside words too, but a star between numbers is a multiplication.
  [
    /(?<!\d)\*(?=[\p{L}\p{N}“"'(])[^*]*[\p{L}\p{N}.,!?”"')]\*(?!\d)/u,
    'bold or italic marks',
  ],
  [/\\([\\`*_#[\]<>-]|$)/, 'a backslash escape or line break'],
];
function plain(where: Where, text: string) {
  for (const [pattern, name] of symbols)
    if (pattern.test(text))
      fail(where, `${name} would show as symbols. Use plain text: “${text}”`);
  return text;
}

const fieldLine = /^([A-Z][A-Za-z]*):(?:\s+(.*))?$/;

/** Reads the “Field: value” lines at the top, then returns what follows. */
function readFields<Required extends string, Optional extends string = never>(
  where: Where,
  lines: string[],
  required: readonly Required[],
  optional: readonly Optional[] = [],
) {
  const known: readonly string[] = [...required, ...optional];
  const values: Record<string, string> = {};
  let at = lines.findIndex((line) => line.trim());
  for (; at >= 0 && lines[at]?.trim(); at++) {
    const [, key, value = ''] = fieldLine.exec(lines[at].trim()) ?? [];
    if (!key) {
      if (!Object.keys(values).length) break;
      fail(
        where,
        `Expected “Field: value” on one line, or a blank line before the text. Found “${lines[at]}”`,
      );
    }
    if (!known.includes(key))
      fail([...where, key], 'Unknown field. Use ' + known.join(', '));
    if (key in values) fail([...where, key], 'Repeated field');
    if (!value.trim()) fail([...where, key], 'This field is empty');
    values[key] = plain([...where, key], value.trim());
  }
  for (const key of required)
    if (!(key in values)) fail([...where, key], 'This field is missing');
  const rest = at < 0 ? [] : lines.slice(at);
  const stray = rest.find((line) =>
    known.includes(fieldLine.exec(line.trim())?.[1] ?? ''),
  );
  if (stray)
    fail(where, `Move “${stray.trim()}” up, before the first blank line`);
  return {
    values: values as Record<Required, string> &
      Partial<Record<Optional, string>>,
    rest,
  };
}

function readBlocks(where: Where, lines: string[], headings = false) {
  const blocks: Block[] = [];
  let open: Block | undefined;
  for (const raw of lines) {
    const line = raw.trim();
    const item = /^[-*]\s+(.+)$/.exec(line)?.[1];
    const heading = headings && /^####\s+(.+)$/.exec(line)?.[1];
    if (!line) {
      // A blank line ends a paragraph. A list goes on to the next bullet.
      if (open?.kind !== 'list') open = undefined;
    } else if (heading) {
      blocks.push({ kind: 'heading', text: heading });
      open = undefined;
    } else if (item) {
      if (/^\s/.test(raw))
        fail(where, `Lists can’t be nested. Found “${line}”`);
      plain(where, item);
      if (open?.kind === 'list') open.items.push(item);
      else blocks.push((open = { kind: 'list', items: [item] }));
    } else {
      // Checked here too, because a joined line hides a symbol at its start.
      plain(where, line);
      if (open?.kind === 'text') open.text += ' ' + line;
      else if (open?.kind === 'list' && /^\s/.test(raw))
        open.items.push(open.items.pop() + ' ' + line);
      else blocks.push((open = { kind: 'text', text: line }));
    }
  }
  for (const block of blocks)
    if (block.kind === 'list') block.items.map((item) => plain(where, item));
    else plain(where, block.text);
  return blocks;
}

function readBullets(where: Where, lines: string[]) {
  const [list, ...others] = readBlocks(where, lines);
  if (list?.kind !== 'list' || others.length)
    fail(where, 'Expected one list of “- ” bullets');
  return list.items;
}

/** Skills can open with a paragraph and the main tools. Its groups follow. */
function takeIntro(lines: string[]) {
  const first = lines.findIndex((line) => /^###(\s|$)/.test(line));
  const blocks =
    first < 0 ? [] : readBlocks(['Skills'], lines.splice(0, first));
  const intro = blocks[0]?.kind === 'text' ? blocks.shift() : undefined;
  const main = blocks[0]?.kind === 'list' ? blocks.shift() : undefined;
  if (blocks.length)
    fail(
      ['Skills'],
      'Expected at most one paragraph and one list above the first “### ” entry',
    );
  return {
    skillsIntro: intro?.kind === 'text' ? intro.text : undefined,
    mainSkills: main?.kind === 'list' ? main.items : [],
  };
}

/** One optional paragraph about the group, then its tools. */
function readSkills(where: Where, lines: string[]) {
  const blocks = readBlocks(where, lines);
  const note = blocks[0]?.kind === 'text' ? blocks[0].text : undefined;
  const [list, ...others] = note ? blocks.slice(1) : blocks;
  if (list?.kind !== 'list' || others.length)
    fail(
      where,
      'Expected one list of “- ” bullets, with at most one paragraph above it',
    );
  return { note, skills: list.items };
}

function readPlain(where: Where, lines: string[]) {
  const [first, ...others] = readBlocks(where, lines);
  if (!first) fail(where, 'This section is empty');
  if (first.kind === 'list' || others.length || fieldLine.test(first.text))
    fail(
      where,
      'Expected one plain sentence, or entries that start with “### ”',
    );
  return first.text;
}

/** Titles that differ only in case or spacing look the same to visitors. */
const same = (title: string) => title.toLowerCase().replace(/\s+/g, ' ');

/** Returns nothing for a section that holds only plain text. */
function readEntries(where: Where, lines: string[]) {
  const [before, ...entries] = lines.join('\n').split(/^###(?=\s)/m);
  if (!entries.length) return;
  if (before.trim())
    fail(where, 'Remove the plain text above the first “### ” entry');
  const titles = new Set<string>();
  return entries.map((entry) => {
    const [first, ...body] = entry.split('\n');
    const title = plain(where, first.trim());
    if (!title) fail(where, 'An entry needs a title after “### ”');
    return {
      title,
      where: [...where, title],
      body,
      repeated: titles.size === titles.add(same(title)).size,
    };
  });
}

function month(where: Where, value: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))
    fail(where, `Use a year and month such as 2024-03. Found “${value}”`);
  return value;
}

function link(where: Where, value: string | undefined) {
  if (value && !(/^https:\/\/\S+$/.test(value) && URL.canParse(value)))
    fail(where, `Use a full https:// address. Found “${value}”`);
  return value;
}

function readJob({
  title,
  where,
  body,
}: NonNullable<ReturnType<typeof readEntries>>[number]): Job {
  const { values, rest } = readFields(
    where,
    body,
    ['Company', 'Start', 'End'],
    ['Location'],
  );
  const start = month([...where, 'Start'], values.Start);
  const end =
    values.End === 'present' ? 'present' : month([...where, 'End'], values.End);
  if (end < start) fail([...where, 'End'], `${end} is before Start, ${start}`);
  return {
    role: title,
    company: values.Company,
    start,
    end,
    location: values.Location,
    highlights: readBullets(where, rest),
  };
}

function readCv(lines: string[], readFile: ReadFile): string | CvFile {
  if (!fieldLine.test(lines.find((line) => line.trim())?.trim() ?? ''))
    return readPlain(['CV'], lines);
  const { values, rest } = readFields(['CV'], lines, ['File', 'Updated']);
  if (rest.some((line) => line.trim()))
    fail(['CV'], 'Remove the text after the fields');
  const where = ['CV', 'File'];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.pdf$/.test(values.File))
    fail(where, `Use a name such as first-last-cv.pdf. Found “${values.File}”`);
  const data = readFile(values.File);
  if (!data)
    fail(where, `${values.File} isn’t in the folder with portfolio.md`);
  if (new TextDecoder().decode(data.subarray(0, 5)) !== '%PDF-')
    fail(where, `${values.File} isn’t a PDF`);
  return {
    file: values.File,
    updated: month(['CV', 'Updated'], values.Updated),
    bytes: data.length,
  };
}

function readContact(lines: string[]) {
  const { values, rest } = readFields(['Contact'], lines, ['Email']);
  if (rest.some((line) => line.trim()))
    fail(['Contact'], 'Remove the text after the fields');
  if (
    !/^[a-z0-9]+([._+-][a-z0-9]+)*@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(
      values.Email,
    )
  )
    fail(['Contact', 'Email'], `Use one address. Found “${values.Email}”`);
  return values.Email;
}

// These name other pages, so a project can’t use them.
const taken = [
  'The Office',
  'Desktop',
  'Terminal',
  'Skyway HEX',
  'Profile',
  'Projects',
  'Experience',
  'CV',
  'Case studies',
  'Page not found',
];
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
function readSlug(where: Where, slug: string) {
  if (!slugPattern.test(slug))
    fail(
      [...where, 'Slug'],
      `Use lowercase words joined by hyphens. Found “${slug}”`,
    );
  return slug;
}
function readTools(where: Where, value = '') {
  const tools = value ? value.split(',').map((tool) => tool.trim()) : [];
  if (tools.includes(''))
    fail([...where, 'Tools'], 'Separate the names with one comma each');
  return tools;
}

type ReadFile = (name: string) => Uint8Array | undefined;

function readImage(
  where: Where,
  { Image, Alt }: { Image?: string; Alt?: string },
  readFile: ReadFile,
) {
  if (!Image && !Alt) return;
  if (!Image) fail([...where, 'Image'], 'Alt needs an Image');
  if (!Alt)
    fail([...where, 'Alt'], 'Describe the image for people who can’t see it');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.webp$/.test(Image))
    fail(
      [...where, 'Image'],
      `Use a name such as my-project.webp. Found “${Image}”`,
    );
  const data = readFile(Image);
  if (!data)
    fail([...where, 'Image'], `${Image} isn’t in the folder with portfolio.md`);
  if (new TextDecoder('latin1').decode(data.subarray(8, 12)) !== 'WEBP')
    fail([...where, 'Image'], `${Image} isn’t a WebP picture`);
  return { file: Image, alt: Alt };
}

function readProjects(lines: string[], name: string, readFile: ReadFile) {
  const projects = (
    readEntries(['Projects'], lines) ??
    fail(['Projects'], 'Expected at least one “### ” entry')
  ).map(({ title, where, body, repeated }): Project => {
    if (repeated || [name, ...taken].some((page) => same(page) === same(title)))
      fail(where, 'Another page already has this title');
    const { values, rest } = readFields(
      where,
      body,
      ['Slug', 'Summary'],
      ['Source', 'Demo', 'Image', 'Tools', 'Alt'],
    );
    const notes = readBlocks(where, rest, true);
    if (!notes.length) fail(where, 'Add project notes after a blank line');
    return {
      slug: readSlug(where, values.Slug),
      title,
      summary: values.Summary,
      tools: readTools(where, values.Tools),
      source: link([...where, 'Source'], values.Source),
      demo: link([...where, 'Demo'], values.Demo),
      image: readImage(where, values, readFile),
      notes,
    };
  });
  for (const [i, { slug, title }] of projects.entries())
    if (projects.findIndex((project) => project.slug === slug) !== i)
      fail(['Projects', title, 'Slug'], `“${slug}” is already used`);
  if (!projects.some(({ slug }) => slug === demoSlug))
    fail(
      ['Projects'],
      `Keep the project with the slug ${demoSlug}. Terminal and existing links use it`,
    );
  return projects;
}

function readCaseStudies(lines: string[], used: string[]) {
  const slugs = new Set<string>();
  return (
    readEntries(['Case studies'], lines)?.map(
      ({ title, where, body, repeated }): CaseStudy => {
        if (repeated || used.some((page) => same(page) === same(title)))
          fail(where, 'Another page already has this title');
        const { values, rest } = readFields(
          where,
          body,
          ['Slug', 'Summary'],
          ['Tools'],
        );
        const slug = readSlug(where, values.Slug);
        if (slugs.has(slug))
          fail([...where, 'Slug'], `“${slug}” is already used`);
        slugs.add(slug);
        const article = readBlocks(where, rest, true);
        if (!article.length) fail(where, 'Add the article after a blank line');
        return {
          slug,
          title,
          summary: values.Summary,
          tools: readTools(where, values.Tools),
          body: article,
        };
      },
    ) ?? readPlain(['Case studies'], lines)
  );
}

export function parsePortfolio(
  markdown: string,
  readFile: ReadFile = () => undefined,
): Content {
  const [heading, ...parts] = markdown
    .replaceAll('\r\n', '\n')
    .trim()
    .split(/^## /m);
  const name = /^# ([^\n]+)$/.exec(heading.trim())?.[1].trim();
  if (!name) fail([], 'Expected “# ” and one name, then the “## ” sections');
  const fields = ['Role', 'Skills', 'Experience', 'CV', 'Projects'] as const;
  const extras = ['Intro', 'Contact', 'Case studies'] as const;
  const known = [...fields, ...extras] as const;
  const sections = {} as Record<(typeof fields)[number], string[]> &
    Partial<Record<(typeof extras)[number], string[]>>;
  for (const part of parts) {
    const [first, ...lines] = part.split('\n');
    const title = first.trim();
    const key = known.find((field) => field === title);
    if (!key) fail([title], 'Unknown section. Use ' + known.join(', '));
    if (key in sections) fail([title], 'Repeated section');
    sections[key] = lines;
  }
  for (const field of fields)
    if (!sections[field]) fail([field], 'This section is missing');
  // Takes its lines out of the section, so it comes before the groups.
  const opening = takeIntro(sections.Skills);
  const Skills =
    readEntries(['Skills'], sections.Skills)?.map(
      ({ title, where, body, repeated }) => {
        if (repeated) fail(where, 'Repeated skill group');
        return { title, ...readSkills(where, body) };
      },
    ) ?? readPlain(['Skills'], sections.Skills);
  // A main tool outside the groups would be missing from the full list.
  for (const tool of opening.mainSkills)
    if (
      typeof Skills !== 'string' &&
      !Skills.some(({ skills }) => skills.includes(tool))
    )
      fail(['Skills', tool], 'Add it to a group below too');
  const Projects = readProjects(sections.Projects, name, readFile);
  return {
    name: plain(['Name'], name),
    Role: readPlain(['Role'], sections.Role),
    intro: sections.Intro && readPlain(['Intro'], sections.Intro),
    ...opening,
    email: sections.Contact && readContact(sections.Contact),
    Skills,
    Experience:
      readEntries(['Experience'], sections.Experience)?.map(readJob) ??
      readPlain(['Experience'], sections.Experience),
    CV: readCv(sections.CV, readFile),
    caseStudies:
      sections['Case studies'] &&
      readCaseStudies(sections['Case studies'], [
        name,
        ...taken,
        ...Projects.map(({ title }) => title),
      ]),
    Projects,
  };
}
