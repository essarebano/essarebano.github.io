import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { parsePortfolio } from '../../apps/web/build/content.ts';
import {
  personData,
  placeholderRoutes,
  sitemap,
} from '../../apps/web/build/meta.ts';

const source = readFileSync(
  new URL('../../content/portfolio.md', import.meta.url),
  'utf8',
);
const home = new URL('../../content/', import.meta.url);
const readHome = (name) =>
  existsSync(new URL(name, home)) && readFileSync(new URL(name, home));
test('only complete, unambiguous portfolio sections can ship', () => {
  assert.deepEqual(
    parsePortfolio(source.replaceAll('\n', '\r\n'), readHome),
    parsePortfolio(source, readHome),
  );
  for (const invalid of [
    source.replace('# ', ''),
    source.split('## Projects')[0],
    source + '\n## CV\nRepeated',
    source + '\n## Private\nDraft',
  ]) {
    assert.throws(() => parsePortfolio(invalid, readHome));
  }
});

const folder = new URL('../sample/', import.meta.url);
const sampleSource = readFileSync(new URL('portfolio.md', folder), 'utf8');
const readFile = (name) =>
  existsSync(new URL(name, folder)) && readFileSync(new URL(name, folder));
const parseSample = (from = '', to = '') => {
  assert.ok(sampleSource.includes(from), from);
  return parsePortfolio(
    sampleSource.replace(from, () => to),
    readFile,
  );
};

test('pages stay out of the sitemap only while their text is on the way', () => {
  const content = parsePortfolio(source, readHome);
  // Neither is published. Visitors ask for the CV by email.
  assert.match(content.Experience, /Send me an email/);
  assert.match(content.CV, /Send me an email/);
  assert.equal(content.caseStudies, undefined);
  assert.doesNotMatch(sitemap(content), /case-studies/);
  assert.deepEqual(placeholderRoutes(content), ['/experience/', '/resume/']);
  for (const route of placeholderRoutes(content))
    assert.ok(!sitemap(content).includes(route));

  const sample = parseSample();
  assert.deepEqual(placeholderRoutes(sample), []);
  for (const route of [
    '/experience/',
    '/resume/',
    '/projects/portfolio-os/',
    '/projects/imaginary-atlas/',
    '/case-studies/missing-harbour/',
  ])
    assert.ok(sitemap(sample).includes(route), route);
});

test('entries become jobs, skill groups, a CV file and projects', () => {
  const { skillsIntro, mainSkills, Skills, Experience, CV, Projects } =
    parseSample();
  assert.deepEqual(mainSkills, [Skills[0].skills[1], Skills[1].skills[0]]);
  assert.equal(skillsIntro, 'Mostly fictional tools, listed for a sample.');
  assert.equal(
    parseSample('Mostly fictional tools, listed for a sample.\n').skillsIntro,
    undefined,
  );
  assert.deepEqual(
    Skills.map(({ title, note, skills }) => [title, note, skills.length]),
    [
      [
        'Sample languages',
        'Spoke both of these <i>fluently</i> to an invented robot.',
        2,
      ],
      ['Sample practices', undefined, 1],
    ],
  );
  const [senior, junior] = Experience;
  assert.deepEqual(
    [senior.role, senior.company, senior.start, senior.end, senior.location],
    [
      'Senior sample engineer',
      'Fictional Widgets',
      '2021-03',
      'present',
      'Nowhere, Exampleland',
    ],
  );
  assert.equal(senior.highlights.length, 6);
  // A bullet can continue on an indented line.
  assert.match(senior.highlights[0], /side by side and continue on a second/);
  assert.equal(junior.location, undefined);
  assert.deepEqual(CV, {
    file: 'sample-person-cv.pdf',
    updated: '2024-05',
    bytes: readFile('sample-person-cv.pdf').length,
  });
  assert.deepEqual(
    Projects.map(({ slug, tools, notes }) => [
      slug,
      tools,
      notes.map(({ kind }) => kind),
    ]),
    [
      ['portfolio-os', [], ['text']],
      [
        'imaginary-atlas',
        ['Sampletongue', 'TypeScript'],
        ['heading', 'text', 'heading', 'list'],
      ],
    ],
  );
});

test('case studies are one sentence, articles or nothing at all', () => {
  const section = /## Case studies\n[^]*$/;
  const read = (text) =>
    parsePortfolio(
      sampleSource.replace(section, () => text),
      readFile,
    ).caseStudies;
  assert.equal(read(''), undefined);
  assert.equal(read('## Case studies\n\nSoon.\n\n'), 'Soon.');
  const [article] = parseSample().caseStudies;
  assert.deepEqual(
    [article.slug, article.tools, article.body.map(({ kind }) => kind)],
    ['missing-harbour', ['Sampletongue', 'React'], ['text', 'heading', 'list']],
  );
  for (const [from, to, problem] of [
    ['Slug: missing-harbour', 'Slug: Missing', /Slug › Use lowercase/],
    ['Nobody asked for this imaginary article.', '', undefined],
    ['### The harbour that was not there', '### Imaginary atlas', /Another/],
    ['### The harbour that was not there', '### Case studies', /Another/],
    ['Tools: Sampletongue, React', 'Tools: Sampletongue,, React', /comma/],
  ])
    if (problem) assert.throws(() => parseSample(from, to), problem);
    else assert.equal(parseSample(from, to).caseStudies[0].body.length, 2);
  assert.throws(
    () => read('## Case studies\n\n### A\n\nSlug: a\nSummary: B\n\n'),
    /Add the article after a blank line/,
  );
});

test('contact is optional and takes one email address', () => {
  const contact = (text) =>
    parsePortfolio(
      source.replace(/## Contact\n[^]*?(?=## Skills)/, () => text),
      readHome,
    ).email;
  assert.equal(contact(''), undefined);
  assert.equal(
    contact('## Contact\n\nEmail: a.b_c@example.com\n\n'),
    'a.b_c@example.com',
  );
  for (const [text, message] of [
    ['Email:', 'Contact › Email › This field is empty'],
    ['Email: a@b', 'Contact › Email › Use one address'],
    [
      'Email: a@example.com?bcc=b@example.com',
      'Contact › Email › Use one address',
    ],
    ['Phone: 1', 'Contact › Phone › Unknown field'],
    ['Email: a@example.com\n\nCall me', 'Contact › Remove the text after'],
  ])
    assert.throws(
      () => contact(`## Contact\n\n${text}\n\n`),
      ({ message: actual }) => actual.startsWith('portfolio.md: ' + message),
      text,
    );
});

test('a mistake names its section, entry and field', () => {
  const job = 'Experience › Senior sample engineer';
  for (const [from, to, message] of [
    [
      'Company: Fictional Widgets\n',
      '',
      job + ' › Company › This field is mis',
    ],
    [
      'Company: Fictional Widgets',
      'Company:',
      job + ' › Company › This field is e',
    ],
    ['Company: F', 'Employer: F', job + ' › Employer › Unknown field'],
    ['End: present', 'End: now', job + ' › End › Use a year and month'],
    ['Start: 2021-03', 'Start: March 2021', job + ' › Start › Use a year'],
    ['End: present', 'End: 2020-01', job + ' › End › 2020-01 is before Start'],
    [
      'End: present\n',
      'End: present\nEnd: present\n',
      job + ' › End › Repeated',
    ],
    ['End: present', '\nEnd: present', job + ' › End › This field is missing'],
    ['\nLocation: N', '\n\nLocation: N', job + ' › Move “Location: Nowhere'],
    ['- Led', 'Led', job + ' › Expected one list'],
    ['- Led', '- **Led**', job + ' › bold or italic marks'],
    ['- Led', '- *Led*', job + ' › bold or italic marks'],
    ['- Led', '- [Led](https://example.com)', job + ' › a Markdown link'],
    ['- Led', '- `Led`', job + ' › code marks'],
    ['- Led', '- ~~Led~~', job + ' › strikethrough or code marks'],
    ['- Led', '- Led[^1]', job + ' › a footnote'],
    ['- Led', '- un*frigging*led', job + ' › bold or italic marks'],
    ['- Led', '- one—*two*—three', job + ' › bold or italic marks'],
    ['- Led', '- - -\n- Led', job + ' › a rule, or an empty or nested bullet'],
    ['- Led', '-\n- Led', job + ' › a rule, or an empty or nested bullet'],
    // The next line continues this bullet, which would hide the backslash.
    ['- Led', '- Led\\\n  and', job + ' › a backslash escape or line break'],
    ...[
      ['~~~js\ncode\n~~~', 'strikethrough or code marks'],
      ['a | b\n--- | ---\n1 | 2', 'a quote, table or rule'],
      ['a | b\n:-- | --:\n1 | 2', 'a quote, table or rule'],
      ['a*b*c', 'bold or italic marks'],
      ['one\\\ntwo', 'a backslash escape or line break'],
      ['* * *', 'a rule, or an empty or nested bullet'],
      ['_ _ _', 'a quote, table or rule'],
      ['[^1]: Source', 'a footnote'],
      ['[docs]: https://example.com', 'a Markdown link'],
    ].map(([text, name]) => [
      '\n#### ',
      '\n' + text + '\n\n#### ',
      'Projects › Imaginary atlas › ' + name,
    ]),
    [
      '- Led',
      '- <!-- draft --> Led',
      job + ' › a comment, which would be public',
    ],
    [
      '- Shipped',
      '#### Shipped\n\n- Shipped',
      job + ' › a heading at this level',
    ],
    ['- Shipped', '  - Shipped', job + ' › Lists can’t be nested'],
    ['### Senior', 'Soon.\n\n### Senior', 'Experience › Remove the plain text'],
    [
      '### Senior sample engineer',
      '###',
      'Experience › An entry needs a title',
    ],
    [
      'File: sample',
      'File: missing',
      'CV › File › missing-person-cv.pdf isn’t in',
    ],
    ['File: sample-person-cv.pdf', 'File: ../cv.pdf', 'CV › File › Use a name'],
    [
      'File: sample-person-cv.pdf',
      'File: portfolio.md',
      'CV › File › Use a name',
    ],
    ['Updated: 2024-05', '', 'CV › Updated › This field is missing'],
    ['Slug: imaginary-atlas\n', '', 'Projects › Imaginary atlas › Slug › This'],
    [
      'imaginary-atlas\nS',
      'Atlas/..\nS',
      'Projects › Imaginary atlas › Slug › Use',
    ],
    [
      'imaginary-atlas\nS',
      'portfolio-os\nS',
      'Projects › Imaginary atlas › Slug › “por',
    ],
    [
      '### Imaginary atlas',
      '### Portfolio OS',
      'Projects › Portfolio OS › Another page',
    ],
    ...[
      'Projects',
      'portfolio os',
      'Portfolio  OS',
      'Terminal',
      'desktop',
      'The office',
      'PROFILE',
      'Page not found',
    ].map((title) => [
      '### Imaginary atlas',
      '### ' + title,
      `Projects › ${title} › Another page already has this title`,
    ]),
    [
      'Slug: portfolio-os',
      'Slug: other',
      'Projects › Keep the project with the slug',
    ],
    [
      'Demo: https',
      'Demo: http',
      'Projects › Imaginary atlas › Demo › Use a full',
    ],
    [
      'Demo: https:',
      'Demo: javascript:',
      'Projects › Imaginary atlas › Demo › Use a',
    ],
    [
      '### Sample practices',
      '### Sample languages',
      'Skills › Sample languages › Rep',
    ],
    [
      '- Sampletongue\n- Mock',
      'More.\n\n- Sampletongue\n- Mock',
      'Skills › Sample languages › Expected one list',
    ],
    [
      '- Mockscript & <b>Fakup</b>\n\n###',
      '- Mockscript\n\nAfter.\n\n###',
      'Skills › Sample languages › Expected one list',
    ],
    [
      'Mostly fictional tools',
      'One.\n\nMostly fictional tools',
      'Skills › Expected at most one paragraph and one list above',
    ],
    [
      '- Mockscript & <b>Fakup</b>\n- Rev',
      '- Mockscript\n- Rev',
      'Skills › Mockscript › Add it to a group below too',
    ],
    ['## CV', '## Private', 'Private › Unknown section'],
  ])
    assert.throws(
      () => parseSample(from, to),
      ({ message: actual }) => {
        assert.ok(
          actual.startsWith('portfolio.md: ' + message),
          actual + ' should start with ' + message,
        );
        return true;
      },
    );
  assert.throws(
    () => parsePortfolio(sampleSource, () => Buffer.from('<html>')),
    /CV › File › sample-person-cv\.pdf isn’t a PDF/,
  );
  for (const plain of [
    'C# and 2 * 3 * 4',
    'snake_case_name',
    '3.5 years',
    'a [x] b',
    '2*3*4 and 5 * x * y',
    'C++ and C*',
    '*.ts and src/*.js',
    'a_b.ts, ~/notes and C:\\Users',
    '$5–$10 | €20 - €30',
    '~5 years, 50% - 60%',
    'Rated 5* by 4* hotels',
  ])
    assert.ok(
      parseSample('- Sampletongue\n- Mock', '- ' + plain + '\n- Mock').Skills[0]
        .skills[0] === plain,
      plain,
    );
});

test('project titles can’t repeat the name of any page', () => {
  const read = (path) =>
    readFileSync(new URL('../../apps/web/' + path, import.meta.url), 'utf8');
  const names = [
    ...[
      'index.html',
      'desktop.html',
      'terminal.html',
      'race.html',
      'public/404.html',
    ].map((file) => /<title>(.*?) · /.exec(read(file))[1]),
    ...[
      ...read('src/portfolio/Article.tsx').matchAll(
        /^  '\/[a-z]+\/': '(.+)',$/gm,
      ),
    ].map(([, title]) => title),
  ];
  assert.equal(names.length, 9);
  for (const name of names)
    assert.throws(
      () => parseSample('### Imaginary atlas', '### ' + name),
      /Another page already has this title/,
      name,
    );
});

test('structured data text cannot close its script', () => {
  const data = personData(
    { ...parsePortfolio(source, readHome), Role: '</script>' },
    '/',
  );
  assert.ok(!data.includes('<'));
  assert.equal(JSON.parse(data).jobTitle, '</script>');
});

test('a project picture needs a description and a WebP file', () => {
  const add = (fields, file) =>
    parsePortfolio(
      sampleSource.replace('Slug: imaginary-atlas\n', (slug) => slug + fields),
      (name) => (name === 'atlas.webp' ? file : readFile(name)),
    );
  const webp = Buffer.from('RIFF0000WEBPVP8 ');
  const both = 'Image: atlas.webp\nAlt: An invented harbour\n';
  assert.deepEqual(add(both, webp).Projects[1].image, {
    file: 'atlas.webp',
    alt: 'An invented harbour',
  });
  for (const [fields, file, problem] of [
    ['Image: atlas.webp\n', webp, /Alt › Describe the image/],
    ['Alt: An invented harbour\n', webp, /Image › Alt needs an Image/],
    [both.replace('.webp', '.png'), webp, /Image › Use a name such as/],
    [both, undefined, /Image › atlas\.webp isn’t in the folder/],
    [both, Buffer.from('<svg>'), /Image › atlas\.webp isn’t a WebP/],
  ])
    assert.throws(() => add(fields, file), problem);
});

test('the office and Terminal introduce Essa with the published role', () => {
  const { Role } = parsePortfolio(source, readHome);
  const read = (path) =>
    readFileSync(new URL('../../apps/web/' + path, import.meta.url), 'utf8');
  assert.equal(read('index.html').split(Role).length, 2);
  assert.ok(
    read('src/terminal/Output.tsx').includes(
      `I’m Essa, a ${Role.toLowerCase()}.`,
    ),
  );
});
