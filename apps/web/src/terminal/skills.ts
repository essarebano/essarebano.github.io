import type { Content } from '../../build/content';
import type { Reply } from './chat.ts';
import { intent, isQuestion, normalize, type Mood } from './dialogue.ts';

// Answers about Essa’s skills, in the plain voice of Terminal and in Hammy’s.
// These are the only written replies with career facts. The facts come from Essa,
// so ask Essa before changing one, and never name an employer or a client. A
// tool counts only when content/portfolio.md has it.

type Groups = Content['Skills'];
type Choice = { label: string; run: string };

const ask = {
  list: { label: 'Read about skills', run: 'skills' },
  projects: { label: 'See the projects', run: 'projects' },
  contact: { label: 'Get in touch', run: 'contact' },
  react: { label: 'Ask about React', run: 'Does Essa know React?' },
  typescript: {
    label: 'Ask about TypeScript',
    run: 'Does Essa know TypeScript?',
  },
  testing: { label: 'Ask about testing', run: 'How does Essa test?' },
  aws: { label: 'Ask about AWS', run: 'Has Essa used AWS?' },
  monitoring: {
    label: 'Ask about monitoring',
    run: 'Has Essa used monitoring tools?',
  },
  ai: { label: 'Ask about AI', run: 'Does Essa work with AI?' },
  problem: {
    label: 'Hear about a hard problem',
    run: 'What is a hard problem Essa solved?',
  },
  banking: {
    label: 'Ask about the banking app',
    run: 'What did Essa do on the banking app?',
  },
  store: {
    label: 'Ask about the online store',
    run: 'What did Essa do for the online store?',
  },
} satisfies Record<string, Choice>;

interface Answer {
  plain: string;
  hammy: string;
  mood: Mood;
  next: Choice[];
}
const all: Answer = {
  plain:
    'Mainly React and TypeScript, with PHP on the back end. The full list shows every tool.',
  hammy:
    'React and TypeScript, mostly. PHP too. The full list is longer than my tail.',
  mood: 'curious',
  next: [ask.list, ask.react],
};
const employers: Answer = {
  plain:
    'This site doesn’t name companies. I can tell you what was built, or you can ask Essa for the CV.',
  hammy: 'No names. I’m a hamster, not a filing cabinet. Ask Essa for the CV.',
  mood: 'grumpy',
  next: [ask.list, ask.contact],
};
const home: Answer = {
  plain: 'Essa is based in the Philippines.',
  hammy: 'The Philippines. I’m based in the good chair.',
  mood: 'cozy',
  next: [ask.projects, ask.contact],
};
/** Questions about the work itself, which a list of tools can’t answer. Each
 * fact is also in content/portfolio.md or in an answer below. */
const stories: [RegExp, Answer][] = [
  [
    /^why (should|would) (i|we|anyone|someone) (hire|choose|pick|interview) (you|essa|him|her|them)$|^what (makes|sets) (you|essa) (apart|different|stand out)$/,
    {
      plain:
        'Essa builds web apps for banking, online stores and email marketing with React and TypeScript, and works in PHP on the back end. Ask about a hard problem, or get in touch by email or LinkedIn.',
      hammy:
        'React, TypeScript, PHP, and Essa refills my seeds on time. Get in touch by email or LinkedIn.',
      mood: 'delighted',
      next: [ask.problem, ask.contact],
    },
  ],
  [
    /\b(hard|hardest|difficult|tough|toughest|tricky|trickiest|challenging|complex|interesting|biggest) (technical )?(problem|challenge|bug)s?\b|\bproud(est)?\b(?! of (me|us)\b)|\bperformance\b(?! review)|\b(slow|shopping) carts?\b|^carts?$/,
    {
      plain:
        'Carts of 100 or more items were slow. Essa found out why, then fixed it with Valtio and React Context. Large carts became noticeably faster.',
      hammy:
        'Carts of 100 or more items were slow. Essa found out why and fixed it with Valtio and React Context. I carry 100 seeds. Nobody fixed me.',
      mood: 'energetic',
      next: [ask.react, ask.store],
    },
  ],
  [
    /\b(bank(s|ing)?|fintech)\b(?! holidays?)/,
    {
      plain:
        'Essa helped build shared tables and menus for a corporate banking app and documented them in Storybook. This site doesn’t name the company.',
      hammy:
        'Shared tables and menus for a corporate banking app, documented in Storybook. I bank seeds. In my cheeks.',
      mood: 'curious',
      next: [ask.store, ask.testing],
    },
  ],
  [
    /\bonline (store|shop)s?\b|\be-?commerce\b/,
    {
      plain:
        'Essa worked on an online store’s new back office, which started in React and moved to TypeScript and Next.js, and looked after its releases to AWS.',
      hammy:
        'An online store’s back office, and its releases to AWS. It sold no seeds. I checked.',
      mood: 'grumpy',
      next: [ask.aws, ask.banking],
    },
  ],
  [
    /\bemail marketing\b|\bsubject lines?\b/,
    {
      plain:
        'Essa wrote PHP endpoints for an email marketing platform and built most of a feature that suggests subject lines with AI.',
      hammy:
        'PHP endpoints, and most of a feature that suggests subject lines with AI. Mine would all say “Seeds”.',
      mood: 'energetic',
      next: [ask.ai, ask.banking],
    },
  ],
  [
    /^what (have|has|did) (you|essa|he|she|they) (built|build|made|make|done|do|worked on|work on) (at|for) work$|^what (kind|sort) of (work|apps|projects) (do|does|has|have) (you|essa|he|she|they) (do|done|build|built|work on|worked on)$/,
    {
      plain:
        'A corporate banking app, an online store and an email marketing platform, mostly in React and TypeScript.',
      hammy:
        'A corporate banking app, an online store and an email marketing platform. And my schedule, badly.',
      mood: 'grumpy',
      next: [ask.banking, ask.problem],
    },
  ],
];
/** What a question can be about. The first match answers. */
const topics: [RegExp, Answer][] = [
  [
    /\b(ai|llms?|claude|codex|artificial intelligence|machine learning)\b/,
    {
      plain:
        'Yes. Essa built most of a feature that suggests email subject lines, now released to all customers. Essa also uses Claude Code and Codex to explore code and plan tests.',
      hammy:
        'Yes. Essa built most of a feature that suggests email subject lines. Mine would all say “Seeds”.',
      mood: 'delighted',
      next: [ask.testing, ask.projects],
    },
  ],
  [
    /\b(tests?|testing|tested|playwright|vitest|jest|phpunit|testing library|qa)\b/,
    {
      plain:
        'Playwright for browser tests. Vitest, Jest, React Testing Library and PHPUnit for unit tests.',
      hammy: 'With Playwright, Vitest and Jest. I test things with my teeth.',
      mood: 'grumpy',
      next: [ask.aws, ask.projects],
    },
  ],
  [
    /\b(monitor(s|ing)?|observability|datadog|axiom)\b/,
    {
      plain:
        'Datadog and Axiom, to investigate bugs and check releases. Essa also added the code that sends them data.',
      hammy:
        'Datadog and Axiom, for finding bugs. They named one after a dog. I noticed.',
      mood: 'grumpy',
      next: [ask.aws, ask.testing],
    },
  ],
  [
    /\b(launch ?darkly|feature flag(s|ging)?)\b/,
    {
      plain: 'Yes. Essa used LaunchDarkly for feature flags.',
      hammy:
        'LaunchDarkly, for feature flags. The only flag I need is the one at the finish line.',
      mood: 'energetic',
      next: [ask.monitoring, ask.testing],
    },
  ],
  [
    /\b(aws|amazon web services|cloud|ec2|elastic beanstalk)\b/,
    {
      plain:
        'Yes. Essa looked after releases to AWS for an online store, with EC2 and Elastic Beanstalk.',
      hammy:
        'Yes. Essa looked after releases to AWS for an online store. I looked after the snacks.',
      mood: 'cozy',
      next: [ask.monitoring, ask.list],
    },
  ],
  [
    /\b(back[ -]?end|php|server[ -]side)\b/,
    {
      plain:
        'Yes, in PHP. Essa wrote endpoints for an email marketing platform and connected an AI feature to its service.',
      hammy: 'Yes. PHP, with MongoDB behind it. I only guard the seeds.',
      mood: 'energetic',
      next: [ask.ai, ask.testing],
    },
  ],
  [
    /\b(typescript|ts|next ?js|next\.js)\b/,
    {
      plain:
        'Yes to TypeScript and Next.js. An online store’s new back office started in React, and the team moved to both later.',
      hammy:
        'TypeScript and Next.js, yes. The team moved an online store to them. Nobody asked me to help.',
      mood: 'grumpy',
      next: [ask.testing, ask.list],
    },
  ],
  [
    /\breact\b|\bfront[ -]?end\b/,
    {
      plain:
        'Yes. React is Essa’s main tool, used on a corporate banking app, an online store and an email marketing platform.',
      hammy: 'Yes. React is Essa’s main tool. Mine is a wheel. Next question.',
      mood: 'grumpy',
      next: [ask.typescript, ask.projects],
    },
  ],
];

/** Other ways to write a tool on the list. */
const aliases: Record<string, string[]> = {
  'Ant Design': ['antd'],
  'Ember.js': ['ember'],
  'GitHub Actions': ['github action', 'git hub actions'],
  'Java (JSP)': ['java', 'jsp'],
  JavaScript: ['js'],
  LaunchDarkly: ['launch darkly'],
  'Material UI': ['mui'],
  'Next.js': ['nextjs', 'next js'],
  'Three.js': ['threejs', 'three js'],
  'Node.js': ['node', 'nodejs', 'node js'],
  'React Testing Library': ['testing library'],
  'Redux Toolkit': ['redux'],
  'REST APIs': ['rest api', 'restful api', 'restful apis'],
  SCSS: ['sass'],
  'styled-components': ['styled components'],
  'Tailwind CSS': ['tailwind'],
  'TanStack Query': ['react query', 'tanstack'],
  TypeScript: ['ts'],
};
/** Tools people ask about. They answer “no” until they are on the list. */
const others: Record<string, string> = {
  angular: 'Angular',
  azure: 'Azure',
  'c++': 'C++',
  cypress: 'Cypress',
  django: 'Django',
  figma: 'Figma',
  flutter: 'Flutter',
  gcp: 'Google Cloud',
  golang: 'Go',
  'google cloud': 'Google Cloud',
  graphql: 'GraphQL',
  kotlin: 'Kotlin',
  kubernetes: 'Kubernetes',
  laravel: 'Laravel',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  python: 'Python',
  'react native': 'React Native',
  redis: 'Redis',
  'ruby on rails': 'Ruby on Rails',
  ruby: 'Ruby',
  rust: 'Rust',
  svelte: 'Svelte',
  swift: 'Swift',
  terraform: 'Terraform',
  vue: 'Vue',
  wordpress: 'WordPress',
};
/** These are everyday words too, so they need a question about knowing. */
const words =
  /\b(do|does|can) (you|essa|he|she|they) (know|code in|program in) (go|rust|swift)$/;

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The tools a line names, in its order: on the list, then not on it. */
function named(q: string, groups: Groups) {
  const listed =
    typeof groups === 'string' ? [] : groups.flatMap(({ skills }) => skills);
  const names = new Map<string, string>();
  for (const [word, name] of Object.entries(others)) names.set(word, name);
  for (const tool of listed)
    for (const word of [tool.toLowerCase(), ...(aliases[tool] ?? [])])
      names.set(word, tool);
  // The longest goes first, so “React Testing Library” is not also React.
  const pattern = new RegExp(
    `(?<![\\w.#+-])(${[...names.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escaped)
      .join('|')})(?:\\.js)?(?![\\w#+-]|\\.\\w)`,
    'g',
  );
  const found = new Set(
    [...q.matchAll(pattern)].map(([, word]) => names.get(word)!),
  );
  if (words.test(q)) {
    const word = q.split(' ').at(-1)!;
    found.add(word[0].toUpperCase() + word.slice(1));
  }
  const known = [...found].filter((name) => listed.includes(name));
  return {
    known,
    missing: [...found].filter((name) => !known.includes(name)),
    // “react” on its own asks the same as “Does Essa know React?”
    alone: names.has(q),
  };
}

const list = (names: string[], word: string) =>
  names.length < 2
    ? names.join()
    : names.slice(0, -1).join(', ') + ` ${word} ` + names.at(-1);

function byName(known: string[], missing: string[], groups: Groups): Answer {
  if (!known.length)
    return {
      plain: `${list(missing, 'and')} ${missing.length > 1 ? 'aren’t' : 'isn’t'} on Essa’s list, so I won’t claim it. You can ask Essa by email or on LinkedIn.`,
      hammy: `${list(missing, 'and')}? Not on the list, and I don’t make things up. Essa would know. Send an email.`,
      mood: 'curious',
      next: [ask.list, ask.contact],
    };
  const group =
    known.length === 1 && typeof groups !== 'string'
      ? groups.find(({ skills }) => skills.includes(known[0]))?.title
      : undefined;
  const but = missing.length ? `, but not ${list(missing, 'or')}` : '';
  return {
    plain: `${but ? '' : 'Yes. '}Essa’s list has ${list(known, 'and')}${but || (group ? `, under ${group}` : '')}.`,
    hammy: `${list(known, 'and')}, yes.${but ? ` ${list(missing, 'and')}, no.` : ''} I read the whole list. Twice. It was a slow day.`,
    mood: 'grumpy',
    next: [ask.list, ask.projects],
  };
}

// These lines are about this site, about time or about the visitor.
const elsewhere =
  /\b(this|here|(web)?site|terminal|page|repo(sitory)?|track(ing)?|my|how (many|much|long)|years?)\b/;
const person = '(essa|he|she|they|you)';
const aboutEssa = new RegExp(
  `^(and |so |hey |hi )?(does|do|can|could|has|have|is|are|did) ${person}\\b.*\\b(know|used?|using|work(s|ed|ing)?|writ(e|es|ten)|code[ds]?|coding|program|build|built|do|done|tests?|familiar|comfortable|experienced?|good|great|strong|proficient|learned|handle)\\b` +
    `|^how (does|do|did|has) ${person}\\b|^(what|how) about\\b|\\bexperience (with|in)\\b|^(any )?.+ (experience|skills)$`,
);

// The name of a piece of work, as “the banking app”.
const title =
  /^(the|your|essa's) (\S+ ){1,2}(apps?|platform|shop|store|problem|challenge)$/;

/**
 * Answers a question about what Essa can do, or returns null for any other
 * line. “Skills” on its own still prints the list.
 */
export function aboutSkills(
  line: string,
  groups: Groups = [],
  companion = false,
): Reply | null {
  // The label of a suggestion, typed instead of pressed.
  const input = line.replace(/^\s*(ask|hear|talk) about\b/i, 'What about');
  const q = normalize(input);
  const say = ({ plain, hammy, mood, next }: Answer): Reply => {
    const text = companion ? hammy : plain;
    // “Yes” answers “does Essa”, but not “how does Essa”.
    return {
      text: /^(how|what)\b/.test(q) ? text.replace(/^Yes\. /, '') : text,
      mood,
      next,
    };
  };
  if (/[|<>`$;]|&&/.test(q) || elsewhere.test(q)) return null;
  if (
    /^(where (are|is) (you|essa|he|she|they) (based|located)|(what('?s| is) )?((the|your|essa's) )?location|(are|is) (you|essa) (based|located|living) in .+|where does (essa|he|she|they) live)( now| currently)?$/.test(
      q,
    )
  )
    return say(home);
  if (
    /^(where (has|have|does|do|did) (essa|you|he|she|they) ((currently|now) )?work(ed)?|(which|what) (companies|company|employers?|clients?)\b.*|who (do|does|did|has|have) (you|essa|he|she|they) ((currently|now) )?work(ed)? (for|with))( now| before| currently)?$/.test(
      q,
    )
  )
    return say(employers);
  const story = stories.find(([test]) => test.test(q));
  if (story && (isQuestion(input) || q.split(' ').length < 3 || title.test(q)))
    return say(story[1]);
  // The name of this tool is not a request for the GitHub profile.
  const wanted = intent(input.replace(/\bgit ?hub actions?\b/gi, 'CI'));
  if (/^(contact|resume|github|whoami|help|ls|cat)\b/.test(wanted ?? ''))
    return null;
  const { known, missing, alone } = named(q, groups);
  const subject = alone || wanted === 'skills' || aboutEssa.test(q);
  if (subject && missing.length) return say(byName(known, missing, groups));
  // “Do you use AI?” and “do you test?” ask about the site or the prompt.
  const person =
    alone ||
    /\b(essa|he|she|they|experience|skills|at (work|your job)|professionally)\b/.test(
      q,
    );
  const name = person || /^(what|how) about\b/.test(q);
  if (subject && (wanted === 'skills' || name || known.length))
    for (const [test, answer] of topics)
      if (
        test.test(q) &&
        (person || known.length || !/\b(ai|llms?)\b/.test(q)) &&
        // One written answer covers one tool. A longer list gets every name.
        known.every((tool) => answer.plain.includes(tool))
      )
        return say(answer);
  if (subject && known.length === 1 && known[0] === 'Three.js')
    return say({
      plain: 'Yes. Essa uses Three.js to render the 3D office in Portfolio OS.',
      hammy: 'Three.js renders the 3D office. I keep the chair warm.',
      mood: 'cozy',
      next: [ask.projects, ask.list],
    });
  if (subject && known.length) return say(byName(known, [], groups));
  if (
    wanted === 'skills' &&
    (isQuestion(input) || /^(are|is) /.test(q)) &&
    !/^(show|list|see|view|open|read|can i|could i|may i)\b/.test(q)
  )
    return say(all);
  return null;
}
