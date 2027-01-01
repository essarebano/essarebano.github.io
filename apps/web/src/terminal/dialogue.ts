import type { CommandName } from '@portfolio/shell';
import type { ArtName } from './art.ts';
export type Mood =
  'grumpy' | 'energetic' | 'sleepy' | 'cozy' | 'curious' | 'delighted';
export const topics = {
  stack:
    'Portfolio OS uses React and TypeScript for the desktop and Three.js for the 3D office. Vite builds the site, Tailwind CSS styles shared components and Storybook documents them.',
  files:
    'Use ls to list files and cat followed by a path to read one. Try cat /portfolio/README.txt.',
  terminal:
    'You can explore projects, read files and ask about Essa’s work. Type help for commands.',
  projects:
    'Portfolio OS is a desktop-style portfolio with tiled windows, a shared filesystem and a component library. Try ls /portfolio/Projects to see the project files.',
  voice: 'I use four short squeaks. My pitch and timing change with my mood.',
};
type Topic = keyof typeof topics;
const topicNames: Record<Topic, string> = {
  stack: 'the Portfolio OS tech stack',
  files: 'the virtual files',
  projects: 'the Projects folder',
  terminal: 'terminal commands',
  voice: 'my four squeaks',
};
export function remember(visited: Topic[], id: Topic) {
  return [...visited.filter((topic) => topic !== id), id];
}
/** Different questions after which Hammy warms up, and then trusts a visitor */
export const familiar = 3;
export const closeFriend = 7;
/** The clue that names the hidden letter */
export const lastHint = 4;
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
    x.count <= closeFriend &&
    Number.isSafeInteger(x.last) &&
    x.last >= 0 &&
    Number.isInteger(x.hint) &&
    x.hint >= 0 &&
    x.hint <= lastHint &&
    typeof x.reply === 'boolean' &&
    (!x.reply || x.count === closeFriend) &&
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
  // “Can I see your CV & projects?” still reads as a question.
  const chained = isQuestion(input) ? /[|<>`$]|&&/ : /[|<>;&`$]/;
  if (chained.test(q) || (otherShell.test(q) && !remark.test(q))) return null;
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
// A question about time or openness gets a different reply from “contact”.
const startDate =
  "(when|how soon) (can|could|would|will|might|are|is) (you|essa) (be )?((able|available|free|ready) to )?(start|join|begin)|((your|essa's) (earliest )?|earliest )start date";
const availability = new RegExp(
  '\\b(available|availability|open to|looking for|hire|hiring|freelance|' +
    startDate +
    ')\\b',
);
export const asksAvailability = (line: string) =>
  availability.test(normalize(line));
// Remote work and time zones depend on the visitor’s own hours. Only these
// shapes ask about them. “Time zones in JavaScript” is about a skill, and pay
// or a past remote job is another question.
const schedule = new RegExp(
  '^(' +
    [
      '(can|could|do|does|would|will|are|is) WHO (be )?((able|willing|open|happy) to )?work(ing)? ((fully|completely|100%) )?remote(ly)?( (from|in|for) .+)?',
      '(do|does|can|would|will) WHO (do|offer|prefer|accept|take) (fully )?remote (work|jobs?|roles?)',
      '(are|is) WHO (fully )?remote',
      '(can|could|do|does|would|will) WHO (work|overlap) (in|with|across) (\\S+ ){0,3}time ?zones?',
      "(what('?s| is)|which is) (your|essa's|his|her|their) time ?zone",
      '(in )?(what|which) time ?zone (are|is|do|does) WHO( (work|live|based|located|working))?( in)?( now)?',
      "((what('?s| is| are| about)|tell me about) )?((the|your|essa's) )?(remote work|time ?zones?)",
    ]
      .join('|')
      .replaceAll('WHO', '(you|essa|he|she|they)') +
    ')( please)?$',
);
export const asksSchedule = (line: string) => schedule.test(normalize(line));
export const asksLinkedIn = (line: string) =>
  /\blinked ?in\b/.test(normalize(line));

const workPatterns: [CommandName, RegExp][] = [
  ['resume', /\b(cv|curriculum vitae)\b|\br[eé]sum[eé](?![a-z])/],
  [
    'contact',
    new RegExp(
      "\\b(contact|e-?mail|phone number|linked ?in|reach (out|you|essa)|get in touch|get hold of|hire|hiring|recruit(er|ers|ing)?|interview|availability|open to (new |contract |freelance |remote |full[- ]time |part[- ]time )?(work|offers|roles?|opportunit(y|ies))|looking for (a )?(new )?(job|work|roles?)|(role|job|work|position)s? (are you|is essa) looking for|freelance|work (together|with (you|essa))|job offer|(job|role|position|opportunity|opening) for (you|essa)|(developer|engineer|dev|front[ -]?end) (job|role|position|vacancy|opening)|(you|essa) on the (job )?market|touch base|ping (me|you|essa)|drop (you|essa) a (line|note|message)|(discuss|(talk|speak|chat) (to (you|essa) )?about) (a|an|the|this|our) (\\w+ )?(job|role|position|opportunity|vacancy|opening)|(what('?s| is)|have|get|give me|share|send me) (your|essa's) number(?! (one|two|of|in|\\d+)\\b)|interested in (a |an |this |our )?(\\w+ )?(job|role|position|opportunity|opening)|(set up|schedule|book|arrange|hop on|jump on|have) (a )?(quick )?(call|chat|meeting)|(can|could) we (talk|chat|meet|speak)|" +
        startDate +
        "|(message|call) (you|essa)|(are you|is (essa|he|she)|are they) available)\\b|^(please )?call me (back|later|asap|tomorrow|(on )?(mon|tues|wednes|thurs|fri|satur|sun)day)$|^let(')?s (talk|chat|speak|connect|meet)( (soon|more|business|sometime|today|tomorrow))?$",
    ),
  ],
  [
    'experience',
    /\b(work history|career|(previous|past|last|current) (jobs?|roles?|employers?|company|companies|experience)|years?( of)? (experience|exp)|how much experience (do|does|has|have) (essa|you|he|she|they)|how many years (do|does) (essa|you|he|she|they) have|how many years (do|does|has|have) (essa|you|he|she|they)\b.*\b(experience|used?|work(ed|ing)?|cod(ed|ing)|programm(ed|ing)|develop(ed|er|ing)|engineer)|work experience|(your|essa's) (experience|background|seniority|job(?! title))|where (has|have|does|do|did) (essa|you|he|she|they) ((currently|now) )?work(ed)?|where (are you|is essa) ((currently|now) )?(working|employed)|who (do|does|did|are|is|have|has) (you|essa) ((currently|now) )?work(ed|ing)? (for|with)|(are you|is essa) ((currently|now) )?(employed|working (at|for))|do you have a job(?! for)|how (senior|junior|experienced) (are you|is essa)|what (level|grade)( of seniority)? (are you|is essa)|(your|essa's) (seniority )?level( of (experience|seniority))?$|what level of (experience|seniority)|how long (has|have) (essa|you|he|she|they) been (coding|programming|developing|working|an? (\w+ )?(developer|engineer|programmer))|(are you|is essa) (a |an )?(junior|mid[ -]?level|senior)|companies|employers?|what experience|show me experience|experience (with|in))\b|^(?!.*\b(great|nice|good|bad|cool|fun|user|this|an?|my)\b).+ experience$/,
  ],
  [
    'skills',
    new RegExp(
      "\\b((your|essa's|technical|show me) skills?|skill ?set|essa good at|you good at|strengths|expertise|speciali[sz]e|technologies (does|do) (essa|you))\\b" +
        '|^(are you|is essa) (an? )?(full|front|back)[ -]?(stack|end)$' +
        '|\\b(essa|you) (the )?(best|strongest) (at|in|with)$' +
        '|\\b(does|can) essa (know|use|code|work with|program)\\b|\\b(can|do) you (code|program)$' +
        '|\\b(can|do) you (know|use|work with|code in|program in) ' +
        skill +
        '(?!\\w)' +
        '|^(?!my\\b).+ skills$|\\b(full|front|back)[ -]?(stack|end) (dev|developer|engineer)\\b' +
        "|\\b(your|essa's) (tech(nical)? )?stack\\b" +
        '|\\b(are you|is essa) (good|great|strong|experienced|familiar|comfortable|proficient) (with|at|in) ' +
        skill +
        '(?!\\w)',
    ),
  ],
  // “Which framework do you use here?” is about this site, not about Essa.
  [
    'skills',
    new RegExp(
      '^(?!.*\\b(here|this|(web)?site|repo(sitory)?|track(ing)?|analytics)\\b).*(' +
        '\\b(what|which) (programming )?(languages?|tech|technologies|tools|frameworks?|libraries|stack) (do|does|can) (you|essa) (use|know|work with|code in|program in)\\b' +
        '|\\b((does|can|do) (he|she|they) (know|use|work with|code in|program in)|(has|have) (essa|you|he|she|they) (ever )?(used|learned|worked with|coded in|programmed in)) ' +
        skill +
        '(?!\\w))',
    ),
  ],
  [
    'projects',
    /\b((your|essa's|recent|best|past|sample|side) (work|projects?|portfolio)|(examples?|samples?) of (your |essa's )?work|work samples?|case stud(y|ies)|(have|has) (you|essa) (ever )?(built|made|shipped) (an?|any|other)\b(?! of\b).*\b(apps?|(web)?sites?|products?|projects?|tools?|games?|things?|software|systems?|platforms?|components?|librar(y|ies))|what (have|has) (you|essa) (built|made|worked on|done)|what did (you|essa) (build|make)|what (projects? (have|has|did|do|are)|(are you|is essa) (working on|building))|see (your|some|essa's) work|worked on)\b|^(see )?portfolio$/,
  ],
  [
    'whoami',
    /^((can|could) you )?(who('?s| is| are) (essa( rebano)?|he|she|they)|(tell me )?(more )?about (essa( rebano)?|me|you|yourself)|introduce essa|what (do (you|they)|does (essa|he|she)) do( (at|for) (a )?(work|living))?|what('?s| is) (your|essa's) (role|job title|title|position|profession)|who (made|built|created|owns|wrote|designed) (this|it|portfolio ?os|this (site|website|portfolio|terminal))|whose (site|website|portfolio|terminal) is this)$/,
  ],
  [
    'github',
    /\b(github|git hub|source code|repo|repository|open source|(see|show me|view|read) (your|essa's) code|code (samples?|examples?))\b/,
  ],
  ['contact', schedule],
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
    /\b(stack|built|technologies|react|typescript|three[. ]?js|vite|tailwind|storybook|frameworks?|libraries)\b/,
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
const wantsHint = (q: string) =>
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
    /^(what('s| is) your name|who are you|what are you|introduce yourself)$/,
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
  const close = p.count === closeFriend;
  const stage = close ? 2 : p.count >= familiar ? 1 : 0;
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
        (p.count >= familiar && turn % 7 === 4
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
    p.hint = Math.min(lastHint, p.hint + 1);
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
      'Fine. What would you like to try instead?',
      base,
      undefined,
      true,
      true,
    );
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
      p.count >= familiar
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
      /^(what (is this built with|is the tech stack)|how do i (read|open) a file|how does your voice work|(tech )?stack|files|voice)$/.test(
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
      undefined,
      true,
      true,
    );
  }
  return say(puzzled[stage][turn % 3], 'curious', undefined, false);
}
