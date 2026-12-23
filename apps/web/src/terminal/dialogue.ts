import type { CommandName } from '@portfolio/shell';
import type { ArtName } from './art.ts';
export type Mood =
  'grumpy' | 'energetic' | 'sleepy' | 'cozy' | 'curious' | 'delighted';
export const topics = {
  stack:
    'PortfolioOS uses React and TypeScript, Vite for builds, Tailwind CSS for shared components and Storybook for documentation.',
  files:
    'Use ls to list files and cat followed by a path to read one. Try cat /portfolio/README.txt.',
  terminal:
    'You can explore projects, read files and ask about Essa’s work. Type help for commands.',
  projects:
    'PortfolioOS is a desktop-style portfolio with tiled windows, a shared filesystem and a component library. Try ls /portfolio/Projects to see the project files.',
  voice: 'I use four short squeaks. My pitch and timing change with my mood.',
};
type Topic = keyof typeof topics;
const topicNames: Record<Topic, string> = {
  stack: 'the PortfolioOS tech stack',
  files: 'the virtual files',
  projects: 'the Projects folder',
  terminal: 'terminal commands',
  voice: 'my four squeaks',
};
export function remember(visited: Topic[], id: Topic) {
  return [...visited.filter((topic) => topic !== id), id];
}
export interface Progress {
  count: number;
  last: number;
  pending: Topic | null;
  hint: number;
  reply: boolean;
  visited: Topic[];
}
export const newProgress = (): Progress => ({
  count: 0,
  last: 0,
  pending: null,
  hint: 0,
  reply: false,
  visited: [],
});
export function validProgress(p: unknown): p is Progress {
  if (!p || typeof p !== 'object') return false;
  const x = p as Progress;
  const topic = (t: unknown) =>
    typeof t === 'string' && Object.hasOwn(topics, t);
  return (
    Number.isInteger(x.count) &&
    x.count >= 0 &&
    x.count <= 7 &&
    Number.isSafeInteger(x.last) &&
    x.last >= 0 &&
    Number.isInteger(x.hint) &&
    x.hint >= 0 &&
    x.hint <= 4 &&
    typeof x.reply === 'boolean' &&
    (!x.reply || x.count === 7) &&
    (x.pending === null || topic(x.pending)) &&
    Array.isArray(x.visited) &&
    x.visited.length <= Object.keys(topics).length &&
    new Set(x.visited).size === x.visited.length &&
    x.visited.every(topic)
  );
}

export const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/,(?=\s|$)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.?!]+$/u, '');
export const isQuestion = (text: string) =>
  /[?？]$/.test(text.trim()) ||
  /^(how|what|where|when|why|who|which|is|can|do|could|would|are|tell me|show me)\b/.test(
    normalize(text),
  );
export function intent(input: string) {
  const q = normalize(input);
  if (
    /^(?:please |can you )?(?:browse|open|show|list|explore|show me) (?:the |your |all )?projects(?: folder)?$/.test(
      q,
    )
  )
    return 'ls /portfolio/Projects';
  if (
    /^(?:list|show|show me|find) (?:the |all )?hidden files(?: in projects)?$/.test(
      q,
    )
  )
    return 'ls -a /portfolio/Projects';
  const letter = q.match(/^(read|open|show me) (the |my )?(postcard|reply)$/);
  if (letter) return 'cat /portfolio/Projects/.' + letter[3];
  // Work questions get a straight answer in both modes. A shell operator means
  // the visitor meant a command, so never guess at one from its words.
  if (/[|<>;&`$]/.test(q)) return null;
  return workPatterns.find(([, test]) => test.test(q))?.[0] ?? null;
}

// “Do you know…” starts many questions. Only these make it one about skills.
const skill =
  '(react|redux|next(\\.?js)?|vue|angular|svelte|typescript|javascript|ts|js|node(\\.?js)?|html|css|tailwind|python|java|kotlin|swift|go|golang|rust|ruby|php|c\\+\\+|c#|sql|graphql|postgres(ql)?|mongodb|aws|azure|gcp|docker|kubernetes|git|figma|vite|webpack|playwright|testing|how to (code|program))';
const workPatterns: [CommandName, RegExp][] = [
  ['resume', /\b(cv|resume|curriculum vitae)\b|résumé/],
  [
    'contact',
    /\b(contact|e-?mail|phone number|linkedin|reach (out|you|essa)|get in touch|get hold of|hire|hiring|recruit(er|ers|ing)?|interview|availability|open to (new )?(work|offers|roles?|opportunit(y|ies))|looking for (a )?(job|work|roles?)|freelance|work (together|with (you|essa))|job offer|(message|call) (you|essa)|(are you|is essa) available)\b|^(please )?call me (back|later|tomorrow)$/,
  ],
  [
    'experience',
    /\b(work history|career|previous (jobs?|roles?)|years of experience|work experience|(your|essa's) (experience|background|job)|where (has|have|does|do|did) (essa|you) work(ed)?|companies|employers?|what experience|show me experience|experience (with|in))\b|^(?!.*\b(great|nice|good|bad|cool|fun|user|this|an?|my)\b).+ experience$/,
  ],
  [
    'skills',
    new RegExp(
      "\\b((your|essa's|technical|show me) skills?|skill ?set|essa good at|you good at|strengths|expertise|speciali[sz]e|technologies (does|do) (essa|you))\\b" +
        '|\\b(does|can) essa (know|use|code|work with|program)\\b|\\b(can|do) you (code|program)$' +
        '|\\b(can|do) you (know|use|work with|code in|program in) ' +
        skill +
        '(?!\\w)' +
        '|^(?!my\\b).+ skills$|\\b(full|front|back)[ -]?(stack|end) (dev|developer|engineer)\\b',
    ),
  ],
  [
    'projects',
    /\b((your|essa's|recent|best|past|sample) (work|projects?)|case stud(y|ies)|what (have|has) (you|essa) (built|made|worked on|done)|see (your|some|essa's) work|worked on)\b/,
  ],
  [
    'whoami',
    /^(who('s| is) essa( rebano)?|(tell me )?(more )?about essa( rebano)?|introduce essa|what does essa do( (at|for) work)?|who (made|built|created|owns|wrote|designed) (this|it|portfolioos|this (site|website|portfolio|terminal))|whose (site|website|portfolio|terminal) is this)$/,
  ],
  ['github', /\b(github|source code|repo|repository|open source)\b/],
];

const topicPatterns: [Topic, RegExp][] = [
  [
    'stack',
    /\b(stack|built|technologies|react|typescript|vite|tailwind|storybook|frameworks?|libraries)\b/,
  ],
  ['files', /\b(files?|folders?|directory|directories|filesystem)\b/],
  ['projects', /\b(projects?|portfolioos|portfolio)\b/],
  ['terminal', /\b(terminal|shell|commands?|zsh)\b/],
  ['voice', /\b(sound|squeaks?|voice)\b/],
];

export function timeMood(hour: number): Mood {
  return hour < 6 || hour >= 22 ? 'sleepy' : hour < 12 ? 'energetic' : 'grumpy';
}
export function greeting(p: Progress, now: Date) {
  const hours = Math.max(0, (now.getTime() - p.last) / 3600000);
  const mood = timeMood(now.getHours());
  const opener = !p.last
    ? 'I’m Hammy, the tech manager. You found my postcard! Hmph. Well done.'
    : hours >= 720
      ? 'A whole month? I wasn’t counting. I was counting.'
      : hours >= 168
        ? 'It’s been a while. I saved your spot. Don’t make it weird.'
        : hours >= 24
          ? 'You’re late. Welcome back!'
          : hours >= 1
            ? 'You again! Good. I mean, fine.'
            : 'Hello again. I was napping.';
  const tail = p.pending
    ? ' Want to continue with ' + topicNames[p.pending] + '?'
    : p.hint && !p.reply
      ? ' Still curious about that sound in Projects?'
      : p.visited.length
        ? ' Last time we explored ' +
          topicNames[p.visited[p.visited.length - 1]] +
          '.'
        : '';
  return {
    text:
      (mood === 'sleepy'
        ? 'It’s late. Go to bed… '
        : mood === 'energetic'
          ? 'Good morning! I’ve already done forty laps. '
          : '') +
      opener +
      tail,
    mood,
  };
}
export const wantsHint = (q: string) =>
  /^(?:what('s| is) (wrong|up|that|hidden|the matter)|what (did you hear|did you find|was that|next|now)|why did you squeak|(?:give me |another |one more |a )?(hint|clue)( please)?|tell me more|i give up)$/.test(
    q,
  );
// Small talk stays inside the character. It never states facts about Essa.
const jokes = [
  'What do I call a slow terminal? A shell with a snail in it!',
  'Why did the cursor blink? It lost a staring contest with me.',
  'I told the folder a secret. Now it’s a hidden file.',
  'I run on a wheel all day and get nowhere. We call it a sprint!',
];
type Line = string | string[];
const chat: [RegExp, Mood | null, Line, ArtName?][] = [
  [
    /^(what('s| is) your name|who are you|what are you)$/,
    'energetic',
    'Hammy, tech manager. I run this terminal, mostly in circles. The postcards are mine too.',
  ],
  [
    /^(are you (real|human|alive|(an? )?(ai|bot|robot|human))|do you (think|use ai))$/,
    'curious',
    'I’m a small program with a set of replies. The bad mood is real, though.',
  ],
  [/\b(jokes?|make me laugh|something funny)\b/, 'delighted', jokes],
  [
    /^(ha(ha)+|hehe|lol|lmao|(that('s| is| was) )?funny)$/,
    'delighted',
    [
      'Heh! Fine, I have more. Ask for a joke.',
      'You laughed! Put that in my review.',
    ],
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(sad|down|lonely|upset|anxious|stressed|unhappy)( today| now| tonight)?$/,
    'cozy',
    [
      'I’m sorry it’s a heavy day. Scoot over. I’ll sit with you for a bit.',
      'That sounds hard. No meetings, no rush. I’m right here.',
    ],
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(tired|sleepy|exhausted)( today| now| tonight)?$/,
    'sleepy',
    'Me too… Let’s rest our eyes for a minute. That’s an order.',
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(happy|good|great|excited|fine|okay|ok|well)( today| now| tonight| thanks| thank you)?$|^(pretty |all |doing )?(good|great|fine|well)( thanks| thank you)?$|^not (too )?bad( thanks| thank you)?$/,
    'delighted',
    'Good! That earns one lap around the desk.',
  ],
  [
    /^(sing|sing( me)? (a )?song|sing for me|make a (sound|noise)|say something|squeak)$/,
    'delighted',
    'Squeak, squeak-squeak, SQUEAK! That’s my whole album.',
  ],
  [
    /^(dance|do a dance)$/,
    'delighted',
    'Left foot, right foot, wiggle! Nobody saw that.',
  ],
  [
    /^(tell me a (bedtime )?story|story|read me a story)$/,
    'cozy',
    [
      'Once there was a cursor who was scared of the dark. So I sat beside it and scowled at the dark. The dark left. The end.',
      'A tiny file hid behind a dot. Everyone walked past until one visitor said “show me all”. They became friends. I’m not crying.',
    ],
  ],
  [
    /^(can i (get|have) a hug|hug( me)?|i need a hug|hugs?|boop|cuddle)$/,
    'cozy',
    'Hmph. Five seconds. …Okay, ten.',
  ],
  [
    /^(show me your face|let me see you|what do you look like|selfie|smile)$/,
    'energetic',
    'This is my happy face. Yes, really.',
  ],
  [
    /\b(my code|a bug|debugging|bugs|it('s| is) broken|does(n't| not) work|compile|deadline)\b/,
    'curious',
    [
      'Explain it to me one line at a time. I’ll frown at the wrong one.',
      'Did you try the smallest thing first? I am the smallest thing. Ask me.',
      'Bugs hide where we’re sure they aren’t. Take a breath, then read it aloud.',
    ],
  ],
  [
    /^(i('m| am) (working|coding|studying|busy)|i have to work)( today| now| tonight)?$/,
    'grumpy',
    'Good. I’ll guard your calendar. No meetings get past me.',
    'coffee',
  ],
  [
    /^(i('m| am) (back|home|here)|did you miss me|i missed you)$/,
    'delighted',
    'You’re back! I kept your chair warm. It’s my chair now.',
  ],
  [
    /^(how old are you|when('s| is) your birthday|when were you born)$/,
    'curious',
    'I count in sprints, not years. This one is almost tolerable.',
  ],
  [
    /^(where do you live|where are you( from)?|where('s| is) your home)$/,
    'cozy',
    'In the good chair in the office. People keep spinning it. I have complained.',
  ],
  [
    /^(what are you doing|watcha doing|sup)$/,
    'grumpy',
    'Managing. It looks a lot like snacking.',
  ],
  [
    /^(tell me a secret|do you have (a )?secrets?)$/,
    'curious',
    'The gold cursor on the globe stays lit all night. Type exit and see. You didn’t hear it from me.',
  ],
  [
    /^(((this|it|that) is|that's|it's|how) )?((so |very |really )?(cool|awesome|amazing|wow|nice|great|neat|beautiful))$/,
    'delighted',
    'Obviously. I supervised.',
  ],
  [
    /^(ok|okay|alright|got it|i see|makes sense|hm+|interesting|yes|yeah|no|nope|sure)$/,
    null,
    [
      'Mhm. I’m listening. This is my listening frown.',
      'Okay! Want a joke, a riddle or a story?',
      'Take your time. I’ll tap my foot.',
    ],
  ],
  [
    /^(hola|bonjour|ciao|hallo|kumusta|konnichiwa|namaste|salut|ola|olá)( hammy)?$/,
    'energetic',
    'Ooh, a new word for hello! Squeak to you too.',
  ],
  [
    /^(happy birthday|merry christmas|happy (new year|holidays|halloween|easter))( hammy)?$/,
    'delighted',
    'And to you! I’m wearing an invisible hat. I did not agree to it.',
  ],
  [
    /^(you('re| are) (so |very )?(annoying|stupid|dumb|ugly|boring|bad)|i hate you|shut up|go away)$/,
    'sleepy',
    'Fine. I’ll nap over there, then. Type exit if you want some quiet.',
  ],
  [
    /\b(weather|raining|sunny|snowing)\b/,
    'grumpy',
    'I can’t see outside from here. Is it a good day for a nap in the sun?',
  ],
  [
    /\b(coffee|tea)\b/,
    'energetic',
    'None for me. You’ve seen how I am already.',
    'coffee',
  ],
  [
    /^(good ?bye|bye|bye bye|see you( later)?|good ?night)( hammy)?$/,
    'cozy',
    'Bye for now! Finally, my nap. …Come back soon.',
  ],
  [
    /^good (morning|afternoon|evening)( hammy)?$/,
    'energetic',
    'Is it? Fine. What are we exploring?',
  ],
  [
    /^(what do you (eat|like to eat)|are you hungry|do you want (a )?snacks?)$/,
    'delighted',
    'Sunflower seeds! I keep forty in each cheek for emergencies. Never ham. It’s only a name.',
  ],
  [
    /^(what do you like|what('s| is) your favou?rite \w+)$/,
    'cozy',
    'Short meetings, hidden files and the sound of someone else typing.',
  ],
  [
    /^(good (job|work|boy|girl)|(you('re| are)|so) (so |very )?(cute|sweet|funny|smart|adorable|nice|cool))( hammy)?$/,
    'cozy',
    ['Stop it. I’m management. …Say it again.', 'Hmph! Thank you.'],
  ],
  [
    /^(sorry|i('m| am) sorry)$/,
    'cozy',
    'Fine. Forgiven. Bring seeds next time.',
  ],
];
function smallTalk(q: string, turn: number) {
  const match = chat.find(([test]) => test.test(q));
  if (!match) return;
  const [, mood, line, art] = match;
  return {
    text: typeof line === 'string' ? line : line[turn % line.length],
    mood,
    art,
  };
}
// The first line of each stage also introduces the wording used by the hints.
const puzzled = [
  [
    'I’m not sure yet. Can you give me a clue?',
    'Nobody briefed me on that. Try asking about projects or files.',
    'Hmph. That’s not on my list. Want a joke instead?',
  ],
  [
    'You’ve got me curious. Can you give me a hint?',
    'I don’t know that one yet. We could play a game, though.',
    'I heard you. I just don’t have an answer. Try the tech stack?',
  ],
  [
    'You stumped me! One tiny hint?',
    'No idea, friend. Tell me more, or ask for a joke.',
    'I checked both cheeks. Only seeds. Try another?',
  ],
];
export function converse(
  input: string,
  progress: Progress,
  base: Mood,
  turn: number,
) {
  const q = normalize(input);
  const p = { ...progress, pending: null as Topic | null };
  const close = p.count === 7;
  const stage = close ? 2 : p.count >= 3 ? 1 : 0;
  const say = (
    text: string,
    mood: Mood = base,
    art?: ArtName,
    known = true,
  ) => ({ text, mood, progress: p, art, known });
  const describe = (id: Topic) => {
    const novel = !p.visited.includes(id);
    p.visited = remember(p.visited, id);
    return say(
      topics[id] +
        (p.count >= 3 && turn % 7 === 4
          ? ' Good question. Don’t let it go to your head.'
          : ''),
      novel ? 'delighted' : base,
    );
  };
  if (wantsHint(q)) {
    if (p.reply)
      return say(
        'We found both letters! You can read them again in Projects. I already have. Twice.',
        'cozy',
      );
    if (!close)
      return say(
        'There’s more to the postcard. Ask me a few more questions and we’ll explore it together.',
        'curious',
      );
    const clues = [
      'Let’s look inside Projects together.',
      'I think someone wrote back. Something is hidden in Projects.',
      'A dot at the start of a filename hides it from a plain listing.',
      'Try ls -a /portfolio/Projects.',
      'Read the second letter with cat /portfolio/Projects/.reply.',
    ];
    p.hint = Math.min(4, p.hint + 1);
    return say(clues[progress.hint], 'curious');
  }
  if (
    /^(where were we|what do you remember|what did we discover|where did we leave off)$/.test(
      q,
    )
  ) {
    p.pending = progress.pending;
    return say(
      'We found ' +
        (p.reply ? 'both letters' : 'the postcard') +
        (p.visited.length
          ? ' and explored ' + p.visited.map((t) => topicNames[t]).join(', ')
          : '') +
        '.' +
        (p.pending
          ? ' Want to continue with ' + topicNames[p.pending] + '?'
          : ''),
    );
  }
  if (
    progress.pending &&
    /^(yes|yeah|yes,? please|sure|ok|go on|show me)$/.test(q)
  )
    return describe(progress.pending);
  if (progress.pending && /^(no|nope|no,? thanks)$/.test(q))
    return say('Fine. What would you like to try instead?');
  if (/^((hi|hey|hello|yo|hiya|howdy)( there)?( hammy)?|hammy)$/.test(q))
    return say(
      close ? 'Hey, you! I cleared my schedule.' : 'Yes? I’m listening.',
      close ? 'cozy' : base,
    );
  if (close && /^(pet|scratch)( hammy)?$/.test(q))
    return say(
      'I did not approve this. …A little to the left, right behind my ears.',
      'cozy',
    );
  if (
    /^((thank you|thanks|thx)( so much| a lot| very much)?|pet|scratch|i love you)( hammy)?$/.test(
      q,
    )
  )
    return say(
      p.count >= 3
        ? 'Hmph. I like exploring with you. Tell no one.'
        : 'You’re welcome. Now back to work.',
      'cozy',
    );
  if (/^(it worked|yay|i won|hooray)$/.test(q))
    return say('You did it! Victory lap!', 'delighted');
  if (/^(how are you( feeling)?|how do you feel|what's your mood)$/.test(q))
    return say(
      {
        grumpy: 'Grumpy. It’s my resting face. I’m fine.',
        energetic: 'Wide awake! Let’s go, let’s go, let’s go!',
        sleepy: 'Sleepy… and grumpy about it.',
        curious: 'Suspicious. Something smells like a hidden file.',
        cozy: 'Warm and cozy. Don’t move.',
        delighted: 'Great! Don’t tell the team.',
      }[base],
    );
  if (
    /^(what can (you|i) do( here)?|what are you capable of|(can you )?help me|i need help|i('m| am) lost)$/.test(
      q,
    )
  )
    return describe('terminal');
  const small = smallTalk(q, turn);
  if (small) return say(small.text, small.mood ?? base, small.art);
  const topic = topicPatterns.find(([, test]) => test.test(q))?.[0];
  if (topic) {
    if (
      /^(what (is this built with|is the tech stack)|how do i (read|open) a file|how does your voice work|stack|files|voice)$/.test(
        q,
      )
    )
      return describe(topic);
    p.pending = topic;
    return say(
      (close ? 'For you, fine. ' : 'If you insist. ') +
        {
          stack: 'Want to hear about the tech stack?',
          voice: 'Want to hear how my squeaks work?',
          files: 'Want to see how to read a file?',
          projects: 'Want to explore Projects?',
          terminal: 'Want to hear what I can do?',
        }[topic],
      'curious',
    );
  }
  return say(puzzled[stage][turn % 3], 'curious', undefined, false);
}
