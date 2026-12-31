import {
  commands,
  expandWord,
  parseShell,
  ShellSyntaxError,
  usage,
  type CommandName,
} from '@portfolio/shell';
import type { Choice } from './chat.ts';
import { isQuestion, remark } from './dialogue.ts';
import { operators, unsupported } from './request.ts';

export interface Printed {
  output: string;
  error?: boolean;
  next?: Choice[];
}

/** Prints quoted text and session variables. Nothing is executed. */
export function echo(
  line: string,
  environment: Readonly<Record<string, string>>,
): Printed {
  // The parser keeps an unquoted semicolon as text and expects nothing after a
  // single “&”, so look for both here.
  const bare = line.replace(/\\.|'[^']*'|"(?:\\.|[^"\\])*"/gs, '');
  if (/[;&]|\|\|/.test(bare)) return { output: unsupported, error: true };
  try {
    const [pipeline] = parseShell(line);
    const [command] = pipeline.commands;
    if (
      pipeline.commands.length > 1 ||
      pipeline.background ||
      command.redirects.length
    )
      return { output: unsupported, error: true };
    return {
      output: command.args
        .map((word) => expandWord(word, environment))
        .join(' '),
    };
  } catch (error) {
    if (error instanceof ShellSyntaxError)
      return {
        output: operators.test(line) ? unsupported : error.message + '.',
        error: true,
      };
    throw error;
  }
}

export function manual(name: string, role: string): Printed {
  const page = name.toLowerCase();
  if (!page)
    return {
      output: 'What manual page do you want? Try man ls or man essa.',
      error: true,
      next: [
        { label: 'Read about Essa', run: 'man essa' },
        { label: 'See all commands', run: 'help' },
      ],
    };
  if (page === 'essa')
    return {
      output: [
        'ESSA(1)                Portfolio Manual                ESSA(1)',
        '',
        'NAME',
        '       essa - ' + role.toLowerCase(),
        '',
        'SYNOPSIS',
        '       whoami | projects | skills | experience | contact',
        '',
        'DESCRIPTION',
        '       Keeps a portfolio you can walk around in. You are inside it.',
        '',
        'BUGS',
        '       Report them on GitHub.',
      ].join('\n'),
      next: [
        { label: 'See the projects', run: 'projects' },
        { label: 'Get in touch', run: 'contact' },
      ],
    };
  if (!Object.hasOwn(commands, page))
    return {
      output: 'No manual entry for ' + name + '.',
      error: true,
      next: recovery,
    };
  const command = page as CommandName;
  const description = commands[command];
  return {
    output: [
      'NAME',
      `       ${command} - ${description[0].toLowerCase()}${description.slice(1)}`,
      '',
      'SYNOPSIS',
      '       ' + (usage[command] ?? command),
      ...(command === 'ls'
        ? [
            '',
            'OPTIONS',
            '       -a     include hidden files',
            '       -l     show type, access and size',
          ]
        : []),
    ].join('\n'),
  };
}

const help: Choice = { label: 'See all commands', run: 'help' };
const files: Choice = {
  label: 'Look through the files',
  run: 'tree /portfolio',
};
const source: Choice = { label: 'Find the source code', run: 'github' };
/** Where to go after anything that failed without its own suggestions. */
export const recovery = [help, files];

// Habits from a real shell. Each reply says what is true here and never claims
// to change anything on the visitor's device.
const habits: [RegExp, string, Choice[]][] = [
  [
    /^sudo\b.*\bsandwich\b/,
    'Okay. It’s a virtual sandwich, though. Zero calories, read-only.',
    [help, files],
  ],
  [
    /^(sudo|su|doas)\b/,
    'guest is not in the sudoers file. I won’t report it.',
    [help, files],
  ],
  [
    /^(vi|vim|nvim)\b/,
    'There’s no vim here. On the bright side, you’ve already exited it.',
    [files, help],
  ],
  [
    /^(nano|emacs)\b|^code( \.|$)/,
    'There’s no editor in this terminal. You can read files with cat.',
    [files, help],
  ],
  [
    /^(rm|mv|cp|mkdir|rmdir|touch|chmod|chown|ln)\b/,
    'This terminal can read files but not change them yet. Everything is still where it was.',
    [files, help],
  ],
  [
    /^git\b/,
    'There’s no git here, but the real repository is public.',
    [source, files],
  ],
  [
    /^(npm|npx|pnpm|yarn|bun|node|deno|python3?|pip3?|ruby|cargo|java|docker|kubectl|brew|apt|apt-get)\b|^make$|^go (run|build|test)\b/,
    'That needs a real computer. This terminal runs only its own commands.',
    [source, help],
  ],
  [
    /^(ssh|curl|wget|ping|telnet|ftp|nc|nslookup|dig)\b/,
    'This terminal has no network access, so nothing was contacted.',
    [help, files],
  ],
  [
    /^(grep|sed|awk)\s+\S|^(head|tail|wc|find|less|more|sort)\s+(-|\S*[./~])/,
    'Text tools aren’t available yet. You can list files with tree and read them with cat.',
    [files, help],
  ],
  [
    /^(ps|top|htop|kill|jobs|df|du|free|uptime)$/,
    'There are no processes to show. Try neofetch for a summary of this system.',
    [{ label: 'Show the summary', run: 'neofetch' }, help],
  ],
  [
    /^(bash|zsh|sh|fish)$/,
    'You’re already in a shell. It’s a small one with a snail in it.',
    [{ label: 'Meet the snail', run: 'say' }, help],
  ],
  [
    /^(reboot|shutdown|halt|poweroff)\b/,
    'I can only turn off the lights.',
    [{ label: 'Turn off the lights', run: 'exit' }, help],
  ],
];
export function habit(input: string): Printed | null {
  const line = input.trim().toLowerCase();
  if (isQuestion(input) || remark.test(line)) return null;
  if (line === 'uname' || line === 'uname -a')
    return { output: 'Portfolio OS browser, a desktop in a web page' };
  const match = habits.find(([test]) => test.test(line));
  return match ? { output: match[1], error: true, next: match[2] } : null;
}
