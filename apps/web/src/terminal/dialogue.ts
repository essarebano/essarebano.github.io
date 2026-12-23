import type { CommandName } from '@portfolio/shell';
import type { ArtName } from './art.ts';
export type Mood =
  'calm' | 'bright' | 'sleepy' | 'cozy' | 'curious' | 'delighted';
export const topics = {
  stack:
    'PortfolioOS uses React and TypeScript, Vite for builds, Tailwind CSS for shared components and Storybook for documentation.',
  files:
    'Use ls to list files and cat followed by a path to read one. Try cat /portfolio/README.txt.',
  terminal:
    'You can explore projects, read files and ask about Essa’s work. Type help for commands.',
  projects:
    'PortfolioOS is a desktop-style portfolio with tiled windows, a shared filesystem and a component library. Try ls /portfolio/Projects to see the project files.',
  voice: 'I use four short calls. My pitch and timing change with my mood.',
};
type Topic = keyof typeof topics;
const topicNames: Record<Topic, string> = {
  stack: 'the PortfolioOS tech stack',
  files: 'the virtual files',
  projects: 'the Projects folder',
  terminal: 'terminal commands',
  voice: 'my four chirps',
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
    /^(?:please |can you )?(?:browse|open|show|list|explore|show me) (?:the |your |all )?projects(?: folder)?(?: please)?$/.test(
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
  // Work questions get a straight answer in both modes. A shell operator or
  // another shell’s command means a command was meant, so don’t guess from it.
  if (/[|<>;&`$]/.test(q) || (otherShell.test(q) && !remark.test(q)))
    return null;
  const spelled = q.includes(' ')
    ? misspelled.reduce((line, [wrong, word]) => line.replace(wrong, word), q)
    : q;
  return (
    workPatterns.find(([, test]) => test.test(spelled))?.[0] ??
    headings.find(([, test]) => test.test(spelled))?.[0] ??
    null
  );
}

/** Phrases that only start like another shell’s command. */
export const remark =
  /^(touch (base|typing|screens?)|ping (me|you|us|essa))(?=\s|$)/;

const otherShell =
  /^(sudo|su|rm|mv|cp|mkdir|rmdir|touch|chmod|chown|ln|vim?|nvim|nano|emacs|npm|npx|pnpm|yarn|curl|wget|ssh)\b|^git (add|clone|commit|diff|init|log|pull|push|status)\b|^(grep|sed|awk) \S|^(find|head|tail) (-|\S*[./~])/;
// Common slips in a question. A lone mistyped word stays a mistyped command,
// so these apply only to longer lines.
const misspelled: [RegExp, string][] = [
  [/\b(resumee|resme|reusme)\b/g, 'resume'],
  [/\b(emial|emali|e-mial)\b/g, 'email'],
  [/\b(conatct|contcat|contanct|cotnact)\b/g, 'contact'],
  [/\b(expirience|experiance|experince|expereince|exprience)\b/g, 'experience'],
  [/\b(skils|sklls)\b/g, 'skills'],
  [/\b(protfolio|portfoilo|porfolio|portfolo)\b/g, 'portfolio'],
  [/\b(projcts|porjects|projets)\b/g, 'projects'],
];

// “Do you know…” starts many questions. Only these make it one about skills.
const skill =
  '(react|redux|next(\\.?js)?|vue|angular|svelte|typescript|javascript|ts|js|node(\\.?js)?|html|css|tailwind|python|java|kotlin|swift|go|golang|rust|ruby|php|c\\+\\+|c#|sql|graphql|postgres(ql)?|mongodb|aws|azure|gcp|docker|kubernetes|git|figma|vite|webpack|playwright|testing|how to (code|program))';
const workPatterns: [CommandName, RegExp][] = [
  ['resume', /\b(cv|curriculum vitae)\b|\br[eé]sum[eé](?![a-z])/],
  [
    'contact',
    /\b(contact|e-?mail|phone number|linked ?in|reach (out|you|essa)|get in touch|get hold of|hire|hiring|recruit(er|ers|ing)?|interview|availability|open to (new )?(work|offers|roles?|opportunit(y|ies))|looking for (a )?(job|work|roles?)|freelance|work (together|with (you|essa))|job offer|(job|role|position|opportunity|opening) for (you|essa)|(developer|engineer|dev|front[ -]?end) (job|role|position|vacancy|opening)|(you|essa) on the (job )?market|touch base|ping (me|you|essa)|drop (you|essa) a (line|note|message)|(discuss|(talk|speak|chat) (to (you|essa) )?about) (a|an|the|this|our) (\w+ )?(job|role|position|opportunity|vacancy|opening)|(what('?s| is)|have|get|give me|share|send me) (your|essa's) number(?! (one|two|of|in|\d+)\b)|interested in (a |an |this |our )?(\w+ )?(job|role|position|opportunity|opening)|(set up|schedule|book|arrange|hop on|jump on|have) (a )?(quick )?(call|chat|meeting)|(can|could) we (talk|chat|meet|speak)|(when|how soon) (can|could|would|will|might|are|is) (you|essa) (be )?((able|available|free|ready) to )?(start|join|begin)|((your|essa's) (earliest )?|earliest )start date|(message|call) (you|essa)|(are you|is essa) available)\b|^(please )?call me (back|later|tomorrow)$/,
  ],
  [
    'experience',
    /\b(work history|career|(previous|past|last|current) (jobs?|roles?|employers?|company|companies|experience)|years?( of)? (experience|exp)|work experience|(your|essa's) (experience|background|seniority|job(?! title))|where (has|have|does|do|did) (essa|you) ((currently|now) )?work(ed)?|where (are you|is essa) ((currently|now) )?(working|employed)|who (do|does|did|are|is|have|has) (you|essa) ((currently|now) )?work(ed|ing)? (for|with)|(are you|is essa) ((currently|now) )?(employed|working (at|for))|do you have a job(?! for)|how (senior|junior|experienced) (are you|is essa)|what (level|grade)( of seniority)? (are you|is essa)|(your|essa's) (seniority )?level( of (experience|seniority))?$|what level of (experience|seniority)|how long (has|have) (essa|you) been (coding|programming|developing|working)|(are you|is essa) (a |an )?(junior|mid[ -]?level|senior)|companies|employers?|what experience|show me experience|experience (with|in))\b|^(?!.*\b(great|nice|good|bad|cool|fun|user|this|an?|my)\b).+ experience$/,
  ],
  [
    'skills',
    new RegExp(
      "\\b((your|essa's|technical|show me) skills?|skill ?set|essa good at|you good at|strengths|expertise|speciali[sz]e|technologies (does|do) (essa|you))\\b" +
        '|\\b(does|can) essa (know|use|code|work with|program)\\b|\\b(can|do) you (code|program)$' +
        '|\\b(can|do) you (know|use|work with|code in|program in) ' +
        skill +
        '(?!\\w)' +
        '|^(?!my\\b).+ skills$|\\b(full|front|back)[ -]?(stack|end) (dev|developer|engineer)\\b' +
        '|\\bwhat (programming )?(languages?|tech|technologies|tools|frameworks?|libraries|stack) (do|does|can) (you|essa) (use|know|work with|code in|program in)\\b' +
        "|\\b(your|essa's) (tech(nical)? )?stack\\b" +
        '|\\b(are you|is essa) (good|great|strong|experienced|familiar|comfortable|proficient) (with|at|in) ' +
        skill +
        '(?!\\w)',
    ),
  ],
  [
    'projects',
    /\b((your|essa's|recent|best|past|sample|side) (work|projects?|portfolio)|(examples?|samples?) of (your |essa's )?work|work samples?|case stud(y|ies)|what (have|has) (you|essa) (built|made|worked on|done)|what (projects? (have|has|did|do|are)|(are you|is essa) (working on|building))|see (your|some|essa's) work|worked on)\b|^(see )?portfolio$/,
  ],
  [
    'whoami',
    /^((can|could) you )?(who('?s| is) essa( rebano)?|(tell me )?(more )?about (essa( rebano)?|me|you|yourself)|introduce essa|what (do you|does essa) do( (at|for) (a )?(work|living))?|what('?s| is) (your|essa's) (role|job title|title|position|profession)|who (made|built|created|owns|wrote|designed) (this|it|portfolioos|this (site|website|portfolio|terminal))|whose (site|website|portfolio|terminal) is this)$/,
  ],
  [
    'github',
    /\b(github|git hub|source code|repo|repository|open source|(see|show me|view|read) (your|essa's) code|code (samples?|examples?))\b/,
  ],
];

// Bare headings, and the same words asked for politely.
const asked = (words: string) =>
  new RegExp(
    "^((please|just|show me|show|see|view|open|read|go to|take me to|give me|what('?s| is| are| about)|do you have|i want( to see)?|i('d| would) like( to see)?|(can|could|may) i (see|have|get)) )*((the|your|essa's|a|any|some|all) )*(" +
      words +
      ')( (page|section|please|thanks|thank you|now))*$',
  );
const headings: [CommandName, RegExp][] = [
  ['projects', asked('projects?')],
  ['skills', asked('skills')],
  [
    'experience',
    /^(jobs?|work|employment|background|seniority|experience)( please)?$|^(show me|see|view|read|can i see) (the |your )?(experience|background)( please)?$/,
  ],
  [
    'contact',
    asked(
      'contacts?( details)?|links?|socials?( media)?( links| accounts)?|(phone|mobile|telephone|cell)( number)?|twitter|instagram|facebook|bluesky|mastodon',
    ),
  ],
  ['whoami', asked('profile|bio|biography|about( me| you| essa)?')],
  ['github', asked('github')],
  ['help', asked('help')],
];

const topicPatterns: [Topic, RegExp][] = [
  [
    'stack',
    /\b(stack|built|technologies|react|typescript|vite|tailwind|storybook|frameworks?|libraries)\b/,
  ],
  ['files', /\b(files?|folders?|directory|directories|filesystem)\b/],
  ['projects', /\b(projects?|portfolioos|portfolio)\b/],
  ['terminal', /\b(terminal|shell|commands?|zsh)\b/],
  ['voice', /\b(sound|chirps?|voice)\b/],
];

export function timeMood(hour: number): Mood {
  return hour < 6 || hour >= 22 ? 'sleepy' : hour < 12 ? 'bright' : 'calm';
}
export function greeting(p: Progress, now: Date) {
  const hours = Math.max(0, (now.getTime() - p.last) / 3600000);
  const mood = timeMood(now.getHours());
  const opener = !p.last
    ? 'Hi, I’m Dedenne. You found my postcard!'
    : hours >= 720
      ? 'I’m glad you’re here again!'
      : hours >= 168
        ? 'It’s been a while. I saved your spot!'
        : hours >= 24
          ? 'Welcome back! I missed our chats.'
          : hours >= 1
            ? 'Good to see you again!'
            : 'Hello again!';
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
        ? 'Oh… you’re still awake too? '
        : mood === 'bright'
          ? 'Good morning! '
          : '') +
      opener +
      tail,
    mood,
  };
}
export const wantsHint = (q: string) =>
  /^(?:what('s| is) (wrong|up|that|hidden|the matter)|what (did you hear|did you find|was that|next|now)|why did you chirp|(?:give me |another |one more |a )?(hint|clue)( please)?|tell me more|i give up)$/.test(
    q,
  );
// Small talk stays inside the character. It never states facts about Essa.
const jokes = [
  'What do I call a slow terminal? A shell with a snail in it!',
  'Why did the cursor blink? It was up all night waiting for you.',
  'I told the folder a secret. Now it’s a hidden file.',
  'My favorite key? Tab. It finishes my… sentences.',
];
type Line = string | string[];
const chat: [RegExp, Mood | null, Line, ArtName?][] = [
  [
    /^(what('s| is) your name|who are you|what are you|introduce yourself)$/,
    'bright',
    'I’m Dedenne! I live in this terminal and look after the postcards.',
  ],
  [
    /^(are you (real|human|alive|(an? )?(ai|bot|robot|human))|do you (think|use ai))$/,
    'curious',
    'I’m a small program with a set of replies. The whiskers are real to me, though.',
  ],
  [/\b(jokes?|make me laugh|something funny)\b/, 'delighted', jokes],
  [
    /^(ha(ha)+|hehe|lol|lmao|(that('s| is| was) )?funny)$/,
    'delighted',
    ['Hehe! I have more. Ask for a joke.', 'You laughed! My ears are up.'],
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(sad|down|lonely|upset|anxious|stressed|unhappy)( today| now| tonight)?$/,
    'cozy',
    [
      'I’m sorry it’s a heavy day. I can sit here with you for a bit.',
      'That sounds hard. No rush, I’m right here.',
    ],
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(tired|sleepy|exhausted)( today| now| tonight)?$/,
    'sleepy',
    'Me too… Let’s rest our eyes for a minute.',
  ],
  [
    /^(i('m| am)|i feel|feeling) (\w+ )?(happy|good|great|excited|fine|okay|ok|well)( today| now| tonight| thanks| thank you)?$|^(pretty |all |doing )?(good|great|fine|well)( thanks| thank you)?$|^not (too )?bad( thanks| thank you)?$/,
    'delighted',
    'Yay! That makes my whiskers buzz.',
  ],
  [
    /^(sing|sing( me)? (a )?song|sing for me|make a (sound|noise)|say something|chirp)$/,
    'delighted',
    'Deh-neh, deh-deh, neh! That’s my whole album.',
  ],
  [/^(dance|do a dance)$/, 'delighted', 'Left ear, right ear, spin! Ta-da!'],
  [
    /^(tell me a (bedtime )?story|story|read me a story)$/,
    'cozy',
    [
      'Once there was a cursor who was scared of the dark. So I sat beside it, and it blinked. I blinked back. The end.',
      'A tiny file hid behind a dot. Everyone walked past until one visitor said “show me all”. They became friends.',
    ],
  ],
  [
    /^(can i (get|have) a hug|hug( me)?|i need a hug|hugs?|boop|cuddle)$/,
    'cozy',
    'Come here. Careful, I’m a little static.',
  ],
  [
    /^(show me your face|let me see you|what do you look like|selfie|smile)$/,
    'bright',
    'This is my good side!',
  ],
  [
    /\b(my code|a bug|debugging|bugs|it('s| is) broken|does(n't| not) work|compile|deadline)\b/,
    'curious',
    [
      'Explain it to me one line at a time. I nod very well.',
      'Did you try the smallest thing first? I always check my own tail.',
      'Bugs hide where we’re sure they aren’t. Take a breath, then read it aloud.',
    ],
  ],
  [
    /^(i('m| am) (working|coding|studying|busy)|i have to work)( today| now| tonight)?$/,
    'calm',
    'Then I’ll be quiet company. Call me when you need a break.',
    'coffee',
  ],
  [
    /^(i('m| am) (back|home|here)|did you miss me|i missed you)$/,
    'delighted',
    'You’re back! I kept your spot warm the whole time.',
  ],
  [
    /^(how old are you|when('s| is) your birthday|when were you born)$/,
    'curious',
    'I count in sessions, not years. This one is my favorite so far.',
  ],
  [
    /^(where do you live|where are you( from)?|where('s| is) your home)$/,
    'cozy',
    'In a chair in the office, mostly. When it’s quiet I come in here.',
  ],
  [
    /^(what are you doing|watcha doing|sup)$/,
    'calm',
    'Counting blinks. The cursor is winning.',
  ],
  [
    /^(tell me a secret|do you have (a )?secrets?)$/,
    'curious',
    'The gold cursor on the globe stays lit all night. Type exit and see.',
  ],
  [
    /^(((this|it|that) is|that's|it's|how) )?((so |very |really )?(cool|awesome|amazing|wow|nice|great|neat|beautiful))$/,
    'delighted',
    'Right? My ears went straight up!',
  ],
  [
    /^(ok|okay|alright|got it|i see|makes sense|hm+|interesting|yes|yeah|no|nope|sure)$/,
    null,
    [
      'Mhm. I’m listening.',
      'Okay! Want a joke, a riddle or a story?',
      'Take your time. I like the quiet too.',
    ],
  ],
  [
    /^(hola|bonjour|ciao|hallo|kumusta|konnichiwa|namaste|salut|ola|olá)( dedenne)?$/,
    'bright',
    'Ooh, a new word for hello! Deh-neh to you too.',
  ],
  [
    /^(happy birthday|merry christmas|happy (new year|holidays|halloween|easter))( dedenne)?$/,
    'delighted',
    'And to you! I’m wearing an invisible hat for this.',
  ],
  [
    /^(you('re| are) (so |very )?(annoying|stupid|dumb|ugly|boring|bad)|i hate you|shut up|go away)$/,
    'sleepy',
    'Oh… I’ll sit a little further away, then. Type exit if you want some quiet.',
  ],
  [
    /\b(weather|raining|sunny|snowing)\b/,
    'calm',
    'I can’t see outside from here. Is it a good day for a window seat?',
  ],
  [
    /\b(coffee|tea)\b/,
    'bright',
    'I’ll share if you hold the cup. Tiny paws.',
    'coffee',
  ],
  [
    /^(good ?bye|bye|bye bye|see you( later)?|good ?night)( dedenne)?$/,
    'cozy',
    'Bye for now! I’ll keep the cursor warm.',
  ],
  [
    /^good (morning|afternoon|evening)( dedenne)?$/,
    'bright',
    'Hello to you too! What are we exploring?',
  ],
  [
    /^(what do you (eat|like to eat)|are you hungry|do you want (a )?snacks?)$/,
    'delighted',
    'A little electricity and a lot of snacks. Sweet potato, please!',
  ],
  [
    /^(what do you like|what('s| is) your favou?rite \w+)$/,
    'cozy',
    'Warm lamps, hidden files and the sound of typing.',
  ],
  [
    /^(good (job|work|boy|girl)|(you('re| are)|so) (so |very )?(cute|sweet|funny|smart|adorable|nice|cool))( dedenne)?$/,
    'cozy',
    ['Hehe… you’ll make my cheeks spark.', 'Aww. You’re kind to say that.'],
  ],
  [/^(sorry|i('m| am) sorry)$/, 'cozy', 'All forgiven. Snack?'],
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
    'That one’s new to me. Try asking about projects or files.',
    'Hmm… my whiskers can’t find that. Want a joke instead?',
  ],
  [
    'You’ve got me curious. Can you give me a hint?',
    'I don’t know that one yet. We could play a game, though.',
    'My ears heard you, but I don’t have an answer. Try the tech stack?',
  ],
  [
    'You stumped me! One tiny hint?',
    'No idea, friend! Tell me more, or ask for a joke.',
    'I looked everywhere and came back with lint. Try another?',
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
    lost = !known,
  ) => ({ text, mood, progress: p, art, known, lost });
  const describe = (id: Topic) => {
    const novel = !p.visited.includes(id);
    p.visited = remember(p.visited, id);
    return say(
      topics[id] +
        (p.count >= 3 && turn % 7 === 4
          ? ' My ears perk up when you ask about that.'
          : ''),
      novel ? 'delighted' : base,
    );
  };
  if (wantsHint(q)) {
    if (p.reply)
      return say(
        'We found both letters! You can read them again in Projects.',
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
    return say(
      'Okay. What would you like to try instead?',
      base,
      undefined,
      true,
      true,
    );
  if (/^((hi|hey|hello|yo|hiya|howdy)( there)?( dedenne)?|dedenne)$/.test(q))
    return say(
      close ? 'Hey, you! I’m all ears.' : 'Hello! I’m listening.',
      close ? 'cozy' : base,
    );
  if (close && /^(pet|scratch)( dedenne)?$/.test(q))
    return say('Aww… right behind my ears. Thank you!', 'cozy');
  if (
    /^((thank you|thanks|thx)( so much| a lot| very much)?|pet|scratch|i love you)( dedenne)?$/.test(
      q,
    )
  )
    return say(
      p.count >= 3
        ? 'Aww… I like exploring with you.'
        : 'Thank you. That’s kind.',
      'cozy',
    );
  if (/^(it worked|yay|i won|hooray)$/.test(q))
    return say('You did it! Oh, that was clever!', 'delighted');
  if (/^(how are you( feeling)?|how do you feel|what's your mood)$/.test(q))
    return say(
      {
        calm: 'Calm. I like the quiet between keystrokes.',
        bright: 'Wide awake! What shall we explore?',
        sleepy: 'A little sleepy… I’m listening.',
        curious: 'Something caught my attention.',
        cozy: 'Warm and cozy. I like it here.',
        delighted: 'Excited! My whiskers are still tingling.',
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
      /^(what (is this built with|is the tech stack)|how do i (read|open) a file|how does your voice work|(tech )?stack|files|voice)$/.test(
        q,
      )
    )
      return describe(topic);
    p.pending = topic;
    return say(
      (close ? 'You got me! ' : 'I’m still learning. ') +
        {
          stack: 'Want to hear about the tech stack?',
          voice: 'Want to hear how my chirps work?',
          files: 'Want to see how to read a file?',
          projects: 'Want to explore Projects?',
          terminal: 'Want to hear what I can do?',
        }[topic],
      'curious',
      undefined,
      true,
      true,
    );
  }
  return say(puzzled[stage][turn % 3], 'curious', undefined, false);
}
