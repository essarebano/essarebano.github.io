export type Mood =
  'calm' | 'bright' | 'sleepy' | 'cozy' | 'curious' | 'delighted';
const topics = {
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
  if (
    /^(who is essa( rebano)?|tell me about essa|what does essa do( (at|for) work)?)$/.test(
      q,
    )
  )
    return 'whoami';
  if (/^(what (are|is) (your|essa's) skills|show me (your )?skills)$/.test(q))
    return 'skills';
  if (/^(show me |what is )(your |essa's )?(work )?experience$/.test(q))
    return 'experience';
  if (/^(where is |show me )(your |essa's )?github$/.test(q)) return 'github';
  return null;
}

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

export function professional(input: string) {
  const q = normalize(input);
  if (
    /^(hello|hi|hey|who are you|what are you|what can (i|you) do( here)?|what are you capable of)$/.test(
      q,
    )
  )
    return topics.terminal;
  if (/^(thanks|thank you)$/.test(q)) return 'You’re welcome.';
  if (/\b(hidden|hint|clue|secret|dotfiles?)\b/.test(q))
    return 'A filename that starts with a dot is hidden. Try ls -a /portfolio/Projects to include hidden files.';
  const topic = topicPatterns.find(
    ([id, test]) => id !== 'voice' && test.test(q),
  )?.[0];
  if (topic && /^[\w '\-]+$/.test(q)) return topics[topic];
  if (isQuestion(input))
    return 'Try asking about projects, files or the technology stack. Type help to see all commands.';
  return null;
}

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
const hands = ['rock', 'paper', 'scissors'];
type Line = string | string[];
const chat: [RegExp, Mood | null, Line][] = [
  [
    /^(what('s| is) your name|who are you|what are you)$/,
    'bright',
    'I’m Dedenne! I live in this terminal and look after the postcards.',
  ],
  [
    /^(are you (real|an? (ai|bot|robot))|do you think)$/,
    'curious',
    'I’m a small program with a set of replies. The whiskers are real to me, though.',
  ],
  [/\b(jokes?|make me laugh|something funny)\b/, 'delighted', jokes],
  [
    /^(ha(ha)+|lol|lmao|that('s| is| was) funny)$/,
    'delighted',
    ['Hehe! I have more. Ask for a joke.', 'You laughed! My ears are up.'],
  ],
  [
    /^(play|play with me|let('s|s) play|play a game|i('m| am) bored|bored)$/,
    'delighted',
    'Yes! Rock, paper or scissors? Type one and I’ll pick mine.',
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
    /^(i('m| am)|i feel|feeling) (\w+ )?(happy|good|great|excited|fine|okay|ok)( today| now| tonight)?$/,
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
  const mine = hands[turn % 3];
  const yours = hands.indexOf(q);
  if (yours >= 0) {
    const result = (yours - (turn % 3) + 3) % 3;
    return {
      text:
        `I picked ${mine}. ` +
        ['A tie! Again?', 'You win! Rematch?', 'I win! Rematch?'][result],
      mood: (result === 2 ? 'delighted' : 'bright') as Mood,
    };
  }
  const match = chat.find(([test]) => test.test(q));
  if (!match) return;
  const [, mood, line] = match;
  return {
    text: typeof line === 'string' ? line : line[turn % line.length],
    mood,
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
  const say = (text: string, mood: Mood = base) => ({
    text,
    mood,
    progress: p,
    portrait: false,
  });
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
    return say('Okay. What would you like to try instead?');
  if (/^(hi|hey|hello)( dedenne)?$/.test(q))
    return say(
      close ? 'Hey, you! I’m all ears.' : 'Hello! I’m listening.',
      close ? 'cozy' : base,
    );
  if (close && /^(pet|scratch)( dedenne)?$/.test(q))
    return {
      ...say('Aww… right behind my ears. Thank you!', 'cozy'),
      portrait: true,
    };
  if (/^(thank you|thanks|pet|scratch|i love you)( dedenne)?$/.test(q))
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
  if (/^(what can you do|what are you capable of)$/.test(q))
    return describe('terminal');
  const small = smallTalk(q, turn);
  if (small) return say(small.text, small.mood ?? base);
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
      (close ? 'You got me! ' : 'I’m still learning. ') +
        {
          stack: 'Want to hear about the tech stack?',
          voice: 'Want to hear how my chirps work?',
          files: 'Want to see how to read a file?',
          projects: 'Want to explore Projects?',
          terminal: 'Want to hear what I can do?',
        }[topic],
      'curious',
    );
  }
  return say(puzzled[stage][turn % 3], 'curious');
}
