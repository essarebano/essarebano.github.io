const fields = [
  'Role',
  'Skills',
  'Experience',
  'CV',
  'Project',
  'Overview',
  'Case study',
] as const;

// Deliberately small Markdown subset. Only the named sections are made public.
export function parsePortfolio(markdown: string) {
  const [heading, ...sections] = markdown
    .trim()
    .replaceAll('\r\n', '\n')
    .split(/^## /m);
  const name = heading
    .trim()
    .match(/^# ([^\n]+)$/)?.[1]
    ?.trim();
  if (!name) throw new Error('Expected a single portfolio name');
  const content = {} as Record<(typeof fields)[number], string>;
  for (const section of sections) {
    const [title, ...lines] = section.split('\n');
    const key = fields.find((field) => field === title);
    if (!key || key in content)
      throw new Error('Unexpected or repeated section ' + title);
    content[key] = lines.join('\n').trim();
  }
  for (const field of fields)
    if (!content[field]) throw new Error('Missing portfolio section ' + field);
  return { name, ...content };
}
export type Content = ReturnType<typeof parsePortfolio>;
