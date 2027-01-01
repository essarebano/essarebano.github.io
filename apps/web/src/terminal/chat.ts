import { commands } from '@portfolio/shell';
import type { ArtName } from './art.ts';
import type { Duel, Hand } from './hands-art.ts';
import { isQuestion, normalize, topics, type Mood } from './dialogue.ts';
import { aboutSkills } from './skills.ts';

// Conversation for the standard prompt, plus short games both modes share.
// Every reply is written here. Nothing states a career fact about Essa, except
// the answers about skills in skills.ts.

export interface Choice {
  label: string;
  run: string;
}
export interface Reply {
  text: string;
  next?: Choice[];
  links?: string[];
  art?: ArtName;
  duel?: Duel;
  mood?: Mood;
  /** What a plain “yes” or “another” asks for next. */
  invite?: string;
  /** A catch-all, so a likely typo can take precedence. */
  vague?: boolean;
}

const go = {
  projects: { label: 'See the projects', run: 'projects' },
  skills: { label: 'Read about skills', run: 'skills' },
  experience: { label: 'Read about experience', run: 'experience' },
  resume: { label: 'Ask for the CV', run: 'resume' },
  contact: { label: 'Get in touch', run: 'contact' },
  stack: { label: 'What is it built with?', run: 'What is this built with?' },
  help: { label: 'See all commands', run: 'help' },
  files: { label: 'Look through the files', run: 'tree /portfolio' },
  more: { label: 'Tell me more', run: 'Tell me more' },
  source: { label: 'Find the source code', run: 'github' },
  joke: { label: 'Tell me a joke', run: 'Tell me a joke' },
  art: { label: 'Show the art', run: 'art' },
  theme: { label: 'Pick a theme', run: 'theme' },
  riddle: { label: 'Try a riddle', run: 'Give me a riddle' },
  rps: { label: 'Rock paper scissors', run: 'Rock paper scissors' },
  number: { label: 'Guess the number', run: 'Guess the number' },
  knock: { label: 'Knock knock', run: 'Knock knock' },
} satisfies Record<string, Choice>;
export const starters = [go.projects, go.stack, go.help];

/** What to offer after a portfolio command, so nobody reaches a dead end. */
export const followUps: Partial<Record<string, Choice[]>> = {
  whoami: [go.projects, go.skills, go.contact],
  projects: [
    { label: 'Browse the project files', run: 'ls /portfolio/Projects' },
    go.stack,
  ],
  skills: [go.projects, go.contact, go.stack],
  experience: [go.contact, go.skills],
  resume: [go.contact, go.projects],
  contact: [go.projects, go.resume],
  github: [go.projects, go.stack],
};

// Follow-ups answer "tell me more". They describe this repository only.
type Topic =
  | 'stack'
  | 'projects'
  | 'files'
  | 'terminal'
  | 'quality'
  | 'privacy'
  | 'making';
const depth: Record<Topic, { lines: string[]; next: Choice[] }> = {
  stack: {
    lines: [
      topics.stack,
      'Window state lives in a small Zustand runtime. The filesystem, shell and window logic are separate packages with no React in them, so each has its own tests.',
      'The office on the homepage is a low-poly 3D room with a 2D Canvas version for browsers without WebGL 2.',
    ],
    next: [go.projects, go.source],
  },
  projects: {
    lines: [
      topics.projects,
      'It began as this terminal. The desktop, the office and the shared files grew around it.',
      'The Architecture app on the desktop walks through the code and the decisions behind it.',
    ],
    next: [go.files, go.source],
  },
  files: {
    lines: [
      topics.files,
      'The files are virtual. /portfolio and /system are read-only, and /home/guest belongs to you and stays in this browser.',
    ],
    next: [go.files, go.help],
  },
  terminal: {
    lines: [
      topics.terminal,
      'Tab completes commands and paths. The up arrow recalls history, the right arrow accepts a gray suggestion, and Ctrl+L clears the screen.',
      'You can also change the theme, draw some art or play a game.',
    ],
    next: [go.help, go.theme, go.art],
  },
  quality: {
    lines: [
      'Every change runs unit tests, type checks and browser tests on desktop and touch layouts before it can merge.',
      'Releases wait for one approval, and the published files are compared with the ones that were tested.',
    ],
    next: [go.stack, go.source],
  },
  privacy: {
    lines: [
      'There is no analytics and no AI service. Replies come from rules in the page, and nothing you type is sent anywhere.',
      'This browser stores preferences and guest files. The desktop also remembers recognized commands. Standalone Terminal forgets its history on reload.',
    ],
    next: [go.files, go.source],
  },
  making: {
    lines: [
      'This site was made with AI tools. The code, artwork, music, sounds and documentation were generated with AI under Essa’s guidance, and every change passes automated tests. The site itself runs no AI.',
    ],
    next: [go.source, go.stack],
  },
};
const topicTests: [Topic, RegExp][] = [
  // “Was this made with AI?” is about how the site was made. “Are you an AI?”
  // is about what runs in it, which the privacy answer covers.
  [
    'making',
    /^(?!are you\b)(?!.*\b(my|data|type|send|collect|messages?|repl(y|ies)|answers?|chat|visitors?|cost)\b)(?=.*\b(ai|llms?|chatgpt|claude|copilot|artificial intelligence)\b).*\b(built|made|wrote|written|created|coded|generated|designed|developed|drew|drawn|(did|used?|using)\b.*\b(build|make|write|create|code|design|develop|draw|help)|(did|has|have) (you|essa|he|she|they) (ever )?used?|how much)\b|\b(did|has|have) (you|essa|he|she|they) .*\b(writ(e|ten)|buil[dt]|ma[dk]e|cod(e|ed)|design(ed)?|drawn?)\b.*\b(himself|herself|themsel(f|ves)|yourself|by hand)\b|\bvibe[ -]?cod(ed|ing)\b/,
  ],
  [
    'privacy',
    /\b(privacy|private|track(ing|ed)?|analytics|cookies?|data do you|collect|spying|record(ing)? me|are you (an? )?(ai|llm|bot|robot|human|real|chatgpt|claude)|ai|llms?|chatgpt|artificial intelligence)\b/,
  ],
  [
    'quality',
    /\b(test(s|ed|ing)?|quality|ci|pipeline|deploy(ed|ment|s)?|release[sd]?|accessib(le|ility)|a11y)\b/,
  ],
  [
    'stack',
    /\b(stack|built|made with|technolog(y|ies)|react|typescript|three[. ]?js|vite|tailwind|storybook|zustand|frameworks?|librar(y|ies)|architecture|how does (this|it) work|code|(what|which) (tech|tools|(programming )?languages?) (do|does|did) (you|essa) use)\b/,
  ],
  ['files', /\b(files?|folders?|directory|directories|filesystem|storage)\b/],
  [
    'projects',
    /\b(projects?|portfolioos|portfolio|desktop|office|website|site|page)\b/,
  ],
  [
    'terminal',
    /\b(terminal|shell|commands?|zsh|bash|shortcuts?|keys?|keyboard|features?)\b/,
  ],
];

export type Game =
  | { kind: 'knock'; who?: string }
  | { kind: 'riddle'; index: number; hinted?: boolean }
  | { kind: 'number'; secret: number; tries: number }
  | { kind: 'rps'; you: number; me: number };

/** What `play` accepts, with the phrase that starts each game. */
const games = {
  rps: go.rps,
  riddle: go.riddle,
  number: go.number,
  knock: go.knock,
};
export const gameNames = Object.keys(games);
export const isGame = (name: string): name is keyof typeof games =>
  Object.hasOwn(games, name);
/** Turns a name from `play` into the phrase that starts it. */
export const gamePhrase = (name: string) =>
  isGame(name) ? normalize(games[name].run) : name;
export const gameChoices: Choice[] = Object.values(games);
/** Plain requests for a game that don’t say which one. */
export const wantsGame = (q: string) =>
  /^((let('s|s) |can we |i want to )?play( (a |some )?games?)?( with (me|you|hammy))?|play hammy|games?|(i('m| am) )?bored)$/.test(
    q,
  );
export const gameMenu = (): Reply => ({
  text: 'What shall we play? Rock paper scissors is best of five.',
  mood: 'delighted',
  next: gameChoices,
});

/** The race has a page of its own, so Terminal can only point to it. */
export function race(input: string, companion = false): Reply | null {
  if (
    !/\bskyway\b|\b(race|racing|driving|car) games?\b|^(play )?((a|the) )?race$|^((is|are) there|do you have|have you got|can (i|we) play) (a |any |some )?games?( here| to play)?$|^(what|which) games? (can (i|we) play|are there|do you have)( here)?$/.test(
      normalize(input),
    )
  )
    return null;
  return {
    text: companion
      ? 'Skyway HEX. I drive, you steer, and six rivals get in the way. There are short games here too.'
      : 'Skyway HEX is a racing game through the Philippines, with six rivals to pass. There are short games here too.',
    mood: 'energetic',
    links: ['/race.html'],
    next: [go.rps, go.riddle],
  };
}

const hands: Hand[] = ['rock', 'paper', 'scissors'];
/** Wins that take a match, best of five. */
const target = 3;
const handChoices: Choice[] = ['Rock', 'Paper', 'Scissors'].map((label) => ({
  label,
  run: label,
}));
function readHand(q: string) {
  const word =
    /^(?:(?:i|i'll) (?:pick|choose|play|go with|say) )?(rock|paper|scissors?|[rps])$/.exec(
      q,
    )?.[1];
  return word ? hands.findIndex((hand) => hand[0] === word[0]) : -1;
}

const riddles: [
  question: string,
  answer: RegExp,
  solution: string,
  hint: string,
][] = [
  [
    'I have keys but open no doors. I have space but no rooms. What am I?',
    /\bkeyboard\b/,
    'a keyboard',
    'Your fingers are probably on it.',
  ],
  [
    'The more of me you take, the more you leave behind. What am I?',
    /\b(foot)?steps?\b/,
    'footsteps',
    'Try going for a walk.',
  ],
  [
    'I blink all day but have no eyes. I wait for you but never sleep. What am I?',
    /\b(cursor|caret)\b/,
    'the cursor',
    'Look at the prompt.',
  ],
  [
    'I start with a dot, so nobody sees me until they ask for all. What am I?',
    /\b(hidden|dot ?)files?\b|\bdotfiles?\b/,
    'a hidden file',
    'ls -a would find me.',
  ],
];

const line = (
  text: string,
  mood: Mood = 'delighted',
  next?: Choice[],
  invite?: string,
): Reply => ({
  text,
  mood,
  next,
  invite,
});
const again: Choice[] = [go.riddle, go.joke];
const stop: Choice = { label: 'Stop playing', run: 'stop' };

/** Begins a game, or returns null when the line doesn’t ask for one. */
export function startGame(
  q: string,
  turn: number,
  random: () => number,
): { reply: Reply; game: Game | null } | null {
  // Naming a hand is enough to begin, and it counts as the first throw.
  if (readHand(q) >= 0 && q.length > 1) {
    const { reply, game } = playGame({ kind: 'rps', you: 0, me: 0 }, q, random);
    return { reply: { ...reply, text: 'Best of five! ' + reply.text }, game };
  }
  if (/\brock[ -]paper[ -](or |and )?scissors?\b|^(play )?rps$/.test(q))
    return {
      reply: {
        ...line(
          'Best of five, so the first to three wins. Ties don’t count. Rock, paper or scissors?',
          'curious',
          [...handChoices, stop],
        ),
        duel: {},
      },
      game: { kind: 'rps', you: 0, me: 0 },
    };
  if (/^(play )?knock knock$/.test(q))
    return {
      reply: line('Who’s there?', 'curious', [stop]),
      game: { kind: 'knock' },
    };
  if (/\briddles?\b/.test(q) && !/\banswer\b/.test(q)) {
    const index = turn % riddles.length;
    return {
      reply: line(riddles[index][0], 'curious', [
        { label: 'Give me a clue', run: 'clue' },
        { label: 'Show the answer', run: 'I give up' },
      ]),
      game: { kind: 'riddle', index },
    };
  }
  if (/\b(guess(ing)? (the |a |my )?(number|game)|number game)\b/.test(q))
    return {
      reply: line(
        'I’m thinking of a number from 1 to 20. What’s your guess?',
        'curious',
        [stop],
      ),
      game: { kind: 'number', secret: 1 + Math.floor(random() * 20), tries: 0 },
    };
  return null;
}

export function playGame(
  game: Game,
  input: string,
  random: () => number = Math.random,
): { reply: Reply; game: Game | null } {
  const q = normalize(input);
  const quit =
    /^((please |can (we|you) |i want to |let('s|s) |how do i )?(stop|quit|cancel|end|exit|leave)( (it|this|that|now|please|playing|guessing|the|game|riddle))*|never ?mind|no more|(i )?give up|i do(n't| not) want to play( anymore)?|((show|tell) (me )?|what('s| is) )the answer)$/.test(
      q,
    );
  if (game.kind === 'knock') {
    if (quit)
      return {
        reply: line('Okay. The door is always open.', 'grumpy'),
        game: null,
      };
    if (game.who)
      return {
        reply: line(
          'Ha! I should have seen that one coming. Got another?',
          'delighted',
          [{ label: 'Knock knock', run: 'Knock knock' }, go.joke],
          'Knock knock',
        ),
        game: null,
      };
    const who = input.trim().replace(/[.?!]+$/, '');
    return {
      reply: line(who + ' who?', 'curious', [stop]),
      game: { kind: 'knock', who },
    };
  }
  if (game.kind === 'riddle') {
    const [question, answer, solution, hint] = riddles[game.index];
    if (quit)
      return {
        reply: line(
          'It was ' + solution + '. Want another?',
          'grumpy',
          again,
          go.riddle.run,
        ),
        game: null,
      };
    if (answer.test(q))
      return {
        reply: line(
          'Yes! It’s ' + solution + '. Want another?',
          'delighted',
          again,
          go.riddle.run,
        ),
        game: null,
      };
    if (
      /\b(hint|clue|repeat|again|what)\b/.test(q) ||
      game.hinted === undefined
    )
      return {
        reply: line(
          /\b(repeat|again)\b/.test(q)
            ? question
            : /\b(hint|clue)\b/.test(q)
              ? hint
              : 'Not quite. ' + hint,
          'curious',
          [{ label: 'Show the answer', run: 'I give up' }],
        ),
        game: { ...game, hinted: true },
      };
    return {
      reply: line(
        'Not that either. Guess again, or say “I give up”.',
        'curious',
        [{ label: 'Show the answer', run: 'I give up' }],
      ),
      game,
    };
  }
  if (game.kind === 'rps') {
    const { you, me } = game;
    const score = `You ${you}, me ${me}.`;
    if (quit)
      return {
        reply: line(
          (you + me ? `We stop at ${you} to ${me}. ` : '') + 'Another time!',
          'grumpy',
          again,
        ),
        game: null,
      };
    const yours = readHand(q);
    if (yours < 0)
      return {
        reply: {
          ...line(
            `Rock, paper or scissors? ${score} Say “stop” to leave.`,
            'curious',
            [...handChoices, stop],
          ),
          duel: {},
        },
        game,
      };
    const mine = Math.floor(random() * 3);
    const picked = `I picked ${hands[mine]}. `;
    // Each hand beats the one before it.
    const won = mine === yours ? null : (yours - mine + 3) % 3 === 1;
    const duel: Duel = { yours: hands[yours], mine: hands[mine], won };
    if (won === null)
      return {
        reply: {
          ...line(picked + 'A tie! Throw again. ' + score, 'curious', [
            ...handChoices,
            stop,
          ]),
          duel,
        },
        game,
      };
    const next = { ...game, you: you + Number(won), me: me + Number(!won) };
    const mood = won ? 'grumpy' : 'delighted';
    if (next.you === target || next.me === target)
      return {
        reply: {
          ...line(
            picked +
              (won
                ? `You win the match ${next.you} to ${next.me}! Rematch?`
                : `I win the match ${next.me} to ${next.you}! Rematch?`),
            mood,
            [{ label: 'Play again', run: go.rps.run }, go.riddle],
            go.rps.run,
          ),
          duel,
        },
        game: null,
      };
    return {
      reply: {
        ...line(
          picked +
            (won ? 'Your point. ' : 'My point. ') +
            `You ${next.you}, me ${next.me}.`,
          mood,
          [...handChoices, stop],
        ),
        duel,
      },
      game: next,
    };
  }
  if (quit)
    return {
      reply: line('It was ' + game.secret + '. Another time!', 'grumpy', again),
      game: null,
    };
  const guess = /^(?:is it |maybe |i guess )?(\d{1,6})$/.exec(q)?.[1];
  if (!guess)
    return {
      reply: line('Type a number from 1 to 20, or say “stop”.', 'curious', [
        stop,
      ]),
      game,
    };
  const tries = game.tries + 1;
  const off = Number(guess) - game.secret;
  if (!off)
    return {
      reply: line(
        `Yes, ${game.secret}! You got it in ${tries} ${tries === 1 ? 'try' : 'tries'}.`,
        'delighted',
        [{ label: 'Play again', run: go.number.run }, go.riddle],
        'Guess the number',
      ),
      game: null,
    };
  return {
    reply: line(
      (Math.abs(off) <= 2 ? 'So close! ' : '') +
        (off > 0 ? 'Lower.' : 'Higher.'),
      'curious',
      [stop],
    ),
    game: { ...game, tries },
  };
}

/** Whether a line during a game asks about something else. A guess phrased as
 * a question and a plea for help both belong to the game. */
export function changesSubject(game: Game, input: string) {
  const q = normalize(input);
  if (
    !isQuestion(input) ||
    q.split(' ').length < 3 ||
    /^(is it|are you an? |are you the |am i|could it be)|\b(hint|clue|repeat|again|answer)\b/.test(
      q,
    ) ||
    (game.kind === 'riddle' && riddles[game.index][1].test(q))
  )
    return false;
  if (
    wantsGame(q) ||
    startGame(q, 0, () => 0) ||
    race(input) ||
    aboutSkills(input)
  )
    return true;
  const reply = chat(input, newContext(), new Date());
  return Boolean(reply && !reply.vague);
}

/** Remembered until the page closes. Nothing here is stored. */
interface Context {
  topic: Topic | null;
  level: number;
  turn: number;
  name: string | null;
  offer: Choice | null;
  invite: string | null;
}
export const newContext = (): Context => ({
  topic: null,
  level: 0,
  turn: 0,
  name: null,
  offer: null,
  invite: null,
});

const notNames =
  /^(an?|the|not|no|later|back|maybe|when|if|now|soon|today|tonight|tomorrow|anytime|sometime|sometimes|at|on|in|after|before|please|crazy|whatever|anything|something)$/;
// “Call me Monday” asks for a call, but someone can be named Wednesday.
const callLater =
  /\bcall me (asap|(mon|tues|wednes|thurs|fri|satur|sun)day)\b/i;
export function introduction(input: string) {
  if (callLater.test(input)) return null;
  const name =
    /^(?:hi,? |hello,? |hey,? )?(?:my name(?:'|’)?(?:s| is)|(?:please |you can |just )?call me) (\p{L}[\p{L}\p{M}'’-]{0,19}(?: \p{L}[\p{L}\p{M}'’-]{0,19})?)[.!]*$/iu
      .exec(input.trim())?.[1]
      .replace(/ please$/i, '');
  if (!name) return null;
  const words = name.split(' ');
  if (words.some((word) => notNames.test(word.toLowerCase()))) return null;
  return words.map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
}

export const accepts = (q: string) =>
  /^((yes|yeah|yep|yup|sure|ok|okay|please|go on)( please| sure)?|(yes |ok |okay |sure )?(another|one more|again|more)( one| joke| riddle| time)?( please)?)$/.test(
    q,
  );
export const declines = (q: string) =>
  /^(no|nope|nah|not now|no more|maybe later)( thanks| thank you)?$/.test(q);

const jokes = [
  'What do you call a slow terminal? A shell with a snail in it.',
  'There are 10 kinds of people. Those who read binary and those who don’t.',
  'I would tell you a UDP joke, but you might not get it.',
  'A SQL query walks up to two tables and asks, “May I join you?”',
  'Why do programmers mix up Halloween and Christmas? Because Oct 31 equals Dec 25.',
];

type Scene = [
  test: RegExp,
  lines: string[] | ((name: string, now: Date) => string),
  next?: Choice[],
  art?: ArtName,
  invite?: string,
];
const scenes: Scene[] = [
  [
    /^(hi|hey|hello|yo|howdy|greetings|hiya|sup|good (morning|afternoon|evening)|hola|bonjour|ciao|hallo|kumusta|konnichiwa|namaste|salut|ola|olá)( there| terminal| essa)?$/,
    (name, now) => {
      const hour = now.getHours();
      const hello =
        hour < 5
          ? 'You’re up late'
          : hour < 12
            ? 'Good morning'
            : hour < 18
              ? 'Good afternoon'
              : 'Good evening';
      return `${hello}${name}. You can explore projects, read files or just talk. What brings you here?`;
    },
    starters,
  ],
  [
    /^(how are you( doing| today)?|how('s| is) it going|what('s| is) up|you ok(ay)?)$/,
    [
      'All processes are calm. How are you?',
      'Running smoothly, thanks. What would you like to look at?',
    ],
    starters,
  ],
  [
    /^(who|what) are you$|^what('s| is) (this|your name)$|^introduce yourself$/,
    [
      'I’m the terminal in Essa’s portfolio. You can explore projects here, run commands or ask a question in plain words. My replies are written rules, so there’s no AI behind them.',
    ],
    starters,
  ],
  [
    /^(what can (i|you) do( here)?|what are you capable of|how (do|does) (i use )?this( work)?|where (do|should) i start|i('m| am) (lost|new here|confused)|get(ting)? started|help me|i need help|what now|what next)$/,
    [topics.terminal],
    [go.projects, go.stack, go.help],
  ],
  [
    /^(thanks|thank you|thx|ty|cheers|salamat|gracias|merci)( so much| a lot| very much)?$/,
    ['You’re welcome.', 'Any time.', 'Happy to help.'],
  ],
  [
    /\b(jokes?|make me laugh|something funny)\b/,
    jokes,
    [{ label: 'Another joke', run: 'Another joke' }, go.riddle],
    undefined,
    'Another joke',
  ],
  [
    /^(ha(ha)+|lol|lmao|hehe|(that('s| is| was) )?(funny|a good one)|nice one)$/,
    ['I’ll be here all session.', 'The snail thought so too.'],
    [{ label: 'Another joke', run: 'Another joke' }, go.riddle],
    undefined,
    'Another joke',
  ],
  [
    /^(surprise me|show me something( cool| fun)?|entertain me|easter eggs?)$/,
    [
      'Try rock paper scissors, a riddle or a guessing game. There may also be a file that prefers not to be listed.',
    ],
    [...gameChoices, go.art],
  ],
  [
    /^(sing|sing( me)? a song|tell me a story|story)$/,
    [
      'Once, a cursor waited all night for a word. At dawn someone typed “hello”. It has blinked happily ever since.',
    ],
    [go.joke, go.art],
  ],
  [
    /^(?!.*\b(not|never|don't)\b)(?=.*\b(i|i'm|im|i've|feeling|had|having)\b).*\b(sad|lonely|upset|anxious|stressed|overwhelmed|depressed|unhappy|(rough|bad|hard) day|burn(ed|t) out)\b|^(i('m| am)|i feel|feeling) (\w+ )?down( today| now| tonight)?$|^i('m| am) not (ok|okay|good|fine|well|happy)$|^i do(n't| not) feel (good|well|great|okay|ok)$|^(sad|lonely|stressed)$/,
    [
      'I’m sorry it’s been heavy. I’m only a small program, but there’s no rush here. If it stays hard, please talk to someone you trust.',
    ],
    [{ label: 'Something gentle', run: 'art palm' }, go.joke],
  ],
  [
    /^(i('m| am)|feeling|i feel) (\w+ )?(tired|sleepy|exhausted)( today| now)?$/,
    ['Then take a break. The prompt will wait for you.'],
    undefined,
    'coffee',
  ],
  [
    /^(i('m| am)|feeling|i feel) (\w+ )?(happy|good|great|excited|fine|okay|ok|well|awesome)( too| today| now| thanks| thank you)?$|^(pretty |all |doing )?(good|great|fine|well)( thanks| thank you| and you)?$|^not (too )?bad( thanks| thank you)?$|^i('m| am) not (sad|upset|stressed)$/,
    ['Good to hear. Where shall we go next?'],
    starters,
  ],
  [
    /\b(coffee|tea|hungry|snacks?)\b/,
    ['One coffee, extra commits.'],
    [go.projects, go.art],
    'coffee',
  ],
  [
    /^(good ?bye|bye( bye)?|see (you|ya)( later)?|good ?night|gotta go|i('m| am) leaving)$/,
    ['Bye for now. Type exit if you’d like me to turn off the lights.'],
    [{ label: 'Turn off the lights', run: 'exit' }, go.contact],
  ],
  [
    /^((this|it|that) is |that('s| is) |so |very |how )?(really |so |very )?(cool|awesome|amazing|nice|neat|great|beautiful|impressive|love(ly)?|wow|sweet)( (site|website|portfolio|terminal|work|job))?$|^i (really )?(love|like) (this|it|your|the)\b.*$|^(good|nice|great) (job|work)$|^well done$|^wow$/,
    [
      'Thank you. The source is public if you want to see how it works.',
      'That’s kind of you. There’s more on the desktop.',
    ],
    [go.source, go.stack],
  ],
  [
    /\b(bugs?|broken|does(n't| not) work|not working|error|issue|feedback|suggestion|typo)\b/,
    [
      'Sorry about that. If something here is broken, a short note on GitHub is the best way to get it fixed.',
    ],
    [go.source, go.help],
  ],
  [
    /^(you('re| are)|this is|that('s| is)) (so |really |very )?(stupid|dumb|useless|bad|terrible|boring|slow|ugly)$|^(you suck|shut up|(i )?hate (you|this|it))$/,
    [
      'Fair enough. Ask in other words, or type help and I’ll show you what I know.',
    ],
    starters,
  ],
  [
    /^(sorry|my bad|oops|whoops)$/,
    ['No harm done. Nothing here can break your computer.'],
  ],
  [
    /\b(weather|raining|sunny|temperature)\b/,
    [
      'I can’t see outside, and I don’t look up your location. The banner follows your clock, though.',
    ],
    [{ label: 'Replay the banner', run: 'banner' }],
  ],
  [
    /\b(meaning of life|answer to (life|everything))\b/,
    ['42. Finding the question took longer.'],
    [go.riddle],
  ],
  [
    /^(vim or emacs|emacs or vim|tabs or spaces|spaces or tabs|dark mode or light mode|light or dark( mode)?)$/,
    ['I’ve seen friendships end over less. I’ll stay neutral.'],
    [go.theme],
  ],
  [
    /\b(themes?|colou?rs?|dark mode|light mode)\b/,
    [
      'There are five themes. Type theme to see them, or theme paper for a light one.',
    ],
    [go.theme],
  ],
  [
    /^(ok|okay|cool|sure|alright|got it|i see|makes sense|hm+|interesting|right|yes|yeah|yep|no|nope|no thanks?)$/,
    ['Whenever you’re ready, ask me something or pick one of these.'],
    starters,
  ],
];

const depthReply = (topic: Topic, level: number, context: Context): Reply => {
  const { lines, next } = depth[topic];
  context.topic = topic;
  context.level = level;
  const last = level >= lines.length - 1;
  context.offer = last ? next[0] : go.more;
  return {
    text: lines[Math.min(level, lines.length - 1)],
    next: last ? next : [go.more, ...next],
  };
};

/** Questions with no published answer. With the companion open, “you” means the
 * companion in personal questions, but still Essa in work ones. */
export function unpublished(input: string, companion = false): Reply | null {
  const q = normalize(input);
  const you = /\b(essa|you|your|he|his|she|her|they|their)\b/.test(q);
  const work =
    /\b(located|location|based(?! on)|salary|compensation|rates?|education|degree|university|college|graduated?|school|study|studied|relocat(e|ion)|visa|sponsorship|right to work|work permit|work authori[sz]ation|(authori[sz]ed|eligible) to work|remote(ly)?|notice period|time ?zone|references?|referees?|vouch for|testimonials?|qualifications?|qualified|certifi(ed|cates?|cations?)|(home|postal) address|your address)\b|\b(do|does|would|will) (you|essa) charge\b(?! (your|a|an|the|my|it)\b)/;
  const personal =
    /\b(how old|age|live|lives|nationality|married|hobbies|birthday|languages? do(es)? (you|essa) speak)\b/;
  // Recruiters also type these as headings, without “you”.
  const heading =
    /^(what('?s| is) )?(the |your )?(expected |desired )?(salary|compensation|day rate|notice period|visa|location)( (expectations?|requirements?|sponsorship|status))?$|^((what('?s| is| are| about)|any|show me|tell me about) )?(the |your )?(academic |educational |professional |work |home |postal )?(education|degrees?|university|qualifications?|certificat(es?|ions?)|references?|referees?|testimonials?|relocation|remote work|address|age|nationality|hobbies)( please)?$/;
  if (!(
    heading.test(q) ||
    (you && work.test(q)) ||
    ((companion ? /\bessa\b/.test(q) : you) && personal.test(q))
  ))
    return null;
  return {
    text: 'That isn’t published here, and I’d rather not guess. These pages have what is.',
    links: ['/about/'],
    next: [go.contact, go.experience, go.projects],
  };
}

/** “How do I exit?” asks for the way out. Only the command itself leaves. */
export function wayOut(input: string, companion = false): Reply | null {
  if (
    !/^(how (do|can|would|should) (i|you|we) |how to )(exit|quit|leave|close|(log|sign) ?(out|off)|get out)( (from|of))?( (this|the|your|it|here))?( (terminal|shell|session|window|page|tab|thing|(web)?site|app))?( please)?$/.test(
      normalize(input),
    )
  )
    return null;
  const { exit } = commands;
  return {
    text: `Type exit ${
      companion
        ? 'and I’ll go for a nap'
        : 'to ' + exit[0].toLowerCase() + exit.slice(1)
    }. To leave, close the Terminal window or the browser tab.`,
    mood: 'sleepy',
    next: [
      {
        label: companion ? 'Let Hammy nap' : 'Turn off the lights',
        run: 'exit',
      },
      go.help,
    ],
  };
}

/** Someone in danger gets one plain answer, whatever mode or game is on. */
export function crisis(input: string): Reply | null {
  return /\b(suicid(e|al)|kill(ing)? my ?self|end(ing)? my life|((want|going) to|wanna|gonna) (die|end it all)|wish i (was|were) dead|(do(n'?t| not)|no longer) (want to|wanna) (live|exist|be alive)(?= (anymore|any more|any longer|because)\b|$|[,.!?;])|self[- ]?harm(ing)?|(hurt|harm)(ing)? my ?self)\b/.test(
    normalize(input),
  )
    ? {
        text: 'I’m really sorry you’re hurting. I’m only a small program, so please talk to a person now. If you’re in danger, call your local emergency number or a crisis line, or reach someone you trust.',
        mood: 'cozy',
      }
    : null;
}

/** The visitor’s name and clock, which both modes know. */
export function facts(input: string, name: string | null, now: Date) {
  const q = normalize(input);
  if (
    /^(what('s| is) my name|who am i|do you (know|remember) (me|my name)( still)?)$/.test(
      q,
    )
  )
    return {
      text: name
        ? `You’re ${name}.`
        : 'You’re guest for now. Say “call me” and a name, and I’ll use it.',
    };
  if (
    /^(what('s| is) the )?(time|date|day)( is it)?( now| today)?$|^((do|can) you (know|tell me) )?what (time|day|date) (is it|it is)( now| today)?$/.test(
      q,
    )
  )
    return {
      text: `It’s ${now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} on ${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, by your clock.`,
    };
  return null;
}

/** Questions about AI, privacy and quality deserve a real answer from Hammy too. */
export function assurance(input: string): Reply | null {
  const q = normalize(input);
  const topic = topicTests.find(([, test]) => test.test(q))?.[0];
  return isQuestion(input) &&
    (topic === 'making' || topic === 'privacy' || topic === 'quality')
    ? { text: depth[topic].lines[0], next: depth[topic].next }
    : null;
}

/** A short line, or one with flags, paths or operators, that was meant as a
 * command. A short remark about “you” or “me” is talking to someone. */
export function readsAsCommand(input: string) {
  const q = normalize(input);
  return (
    !isQuestion(input) &&
    /^[\w./~-]/.test(q) &&
    (/(^|\s)(--?[a-z]|\.{0,2}\/|~|\||&&|[<>]( |$))/.test(q) ||
      (q.split(' ').length < 3 &&
        !/\b(i|you|your|yourself|me|my|we|us|hammy)\b/.test(q)))
  );
}

/** A reply for the standard prompt, or null when the line reads as a command. */
export function chat(input: string, context: Context, now: Date): Reply | null {
  const q = normalize(input);
  const turn = context.turn++;
  // “Tell me more” is about the latest reply, so any other answer drops these.
  const { offer, topic: last } = context;
  context.offer = context.topic = null;

  const name = introduction(input);
  if (name) {
    context.name = name;
    return {
      text: `Nice to meet you, ${name}. I’ve put your name on the prompt until you leave.`,
      next: starters,
    };
  }
  const fact = facts(input, context.name, now);
  if (fact) return fact;
  if (
    last &&
    /^((tell|show) me more|more|go on|continue|and( then)?|what else|anything else|keep going|why|how( so)?|really|explain|elaborate|yes|yeah|yep|sure|ok(ay)?|yes,? please)( please)?$/.test(
      q,
    ) &&
    (offer || !/^(yes|yeah|yep|sure|ok)/.test(q))
  ) {
    if (context.level + 1 < depth[last].lines.length)
      return depthReply(last, context.level + 1, context);
    const { next } = depth[last];
    return { text: 'That’s all I have on that. Where next?', next };
  }
  if (/\b(hidden|hint|clue|secrets?|dotfiles?)\b/.test(q))
    return {
      text: 'A filename that starts with a dot is hidden. Try ls -a /portfolio/Projects to include hidden files.',
      next: [{ label: 'Look for hidden files', run: 'Show hidden files' }],
    };

  const scene = scenes.find(([test]) => test.test(q));
  if (scene) {
    const [, lines, next, art, invite] = scene;
    return {
      text:
        typeof lines === 'function'
          ? lines(context.name ? ', ' + context.name : '', now)
          : lines[turn % lines.length],
      next,
      art,
      invite,
    };
  }
  const topic = topicTests.find(([, test]) => test.test(q))?.[0];
  const words = q.split(' ').length;
  const plain = /^[\p{L}\p{M}\p{N} '’,;:()/.+#-]+$/u.test(q);
  if (topic && plain && (words > 1 || isQuestion(input) || q in depth))
    return depthReply(topic, 0, context);
  // One or two odd words look like a command. A sentence deserves an answer.
  if (isQuestion(input) || (words >= 3 && plain))
    return {
      text: [
        'I don’t have an answer for that one. I know this portfolio best.',
        'That’s outside what I know. Try one of these, or ask in other words.',
        'I couldn’t match that to anything I know. Here’s what I can answer.',
      ][turn % 3],
      next: starters,
      vague: true,
    };
  return null;
}
