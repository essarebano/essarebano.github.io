export const commands = {
  help: 'List available commands',
  whoami: 'Meet Essa',
  projects: 'Browse project notes',
  skills: 'Read the skills summary',
  experience: 'Find out how to request my CV',
  resume: 'Check for the CV',
  contact: 'Find a way to get in touch',
  github: 'Find Essa on GitHub',
  ls: 'List a virtual directory',
  cat: 'Read a virtual file',
  cd: 'Change directory',
  tree: 'Draw a directory as a tree',
  pwd: 'Show the current directory',
  man: 'Read the manual for a command',
  history: 'List recent commands (standalone history clears on reload)',
  echo: 'Print text and session variables',
  date: 'Show your local date and time',
  neofetch: 'Show a summary of this system',
  theme: 'Change the terminal colors',
  art: 'Draw some ASCII art',
  say: 'Let the shell’s snail say something',
  play: 'Play a short game',
  banner: 'Replay the welcome banner',
  clear: 'Clear the terminal',
  exit: 'Say goodbye and return to the prompt',
} as const;
export type CommandName = keyof typeof commands;

/** Commands that take arguments. Every other command runs only on its own. */
export const usage: Partial<Record<CommandName, string>> = {
  ls: 'ls [-al] [path]',
  cat: 'cat path',
  cd: 'cd [path]',
  tree: 'tree [path]',
  man: 'man [command]',
  echo: 'echo [text]',
  theme: 'theme [name]',
  art: 'art [name]',
  say: 'say [text]',
  play: 'play [game]',
};

/** Whole-word shortcuts. Only aliases of commands with usage accept arguments. */
export const aliases: Readonly<Record<string, string>> = {
  ll: 'ls -l',
  la: 'ls -a',
  '..': 'cd ..',
  'cd..': 'cd ..',
  cls: 'clear',
  cv: 'resume',
  about: 'whoami',
  email: 'contact',
  fastfetch: 'neofetch',
  cowsay: 'say',
  logout: 'exit',
  quit: 'exit',
};
