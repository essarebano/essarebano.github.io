import {
  aliases,
  closest,
  commands,
  usage,
  type CommandName,
} from '@portfolio/shell';
import type { Content } from '../../build/content';
import { isArt } from './art.ts';
import { crisis, isGame } from './chat.ts';
import { intent } from './dialogue.ts';
import { aboutSkills } from './skills.ts';
import { isTheme } from './themes.ts';

// Decides whether a line is a command or conversation. People start sentences
// with words like “man” and “cat”, so the rest of the line matters too.

// Names may contain these characters, so only a failed lookup mentions them.
export const operators = /(^|\s)(\||\|\||&&|;|<|>|>>)(\s|$)/;
export const unsupported =
  'Pipes, redirects and chained commands aren’t available yet. Run one command at a time.';

export interface Call {
  command: CommandName;
  arg: string;
}

/** Reads a line as a catalog command, or returns null for anything else. */
export function parse(line: string): Call | null {
  const [first] = /^\S*/.exec(line)!;
  const alias = first.toLowerCase();
  let request = line;
  if (Object.hasOwn(aliases, alias)) {
    const rest = line.slice(first.length);
    const target = aliases[alias];
    if (!rest.trim() || Object.hasOwn(usage, target.split(' ')[0]))
      request = target + rest;
  }
  const [word] = /^\S*/.exec(request)!;
  const name = word.toLowerCase();
  if (!Object.hasOwn(commands, name)) return null;
  const command = name as CommandName;
  const arg = request.slice(word.length).trimStart();
  if (arg.trim() && !Object.hasOwn(usage, name)) return null;
  // These take one word, so “theme is too dark for me” is a remark.
  if (/^(man|theme|art|play)$/.test(name) && /\s/.test(arg.trim())) return null;
  return { command, arg };
}

/** A command that a plain phrase asks for, such as “Projects?”. */
export function phrase(line: string, groups?: Content['Skills']): Call | null {
  // “I want to die because nobody will hire me” is not a question about work.
  if (crisis(line)) return null;
  // A question about one skill deserves an answer, not the whole list.
  if (aboutSkills(line, groups)) return null;
  const known = intent(line);
  if (known) return parse(known);
  const word = /^([a-z]+)[?!.]+$/i.exec(line.trimEnd())?.[1].toLowerCase();
  return word && !Object.hasOwn(usage, word) ? parse(word) : null;
}

/** The command a mistyped line probably meant. Sentences are left alone. */
export function correction(line: string, names: readonly string[]) {
  const [first] = /^\S*/.exec(line)!;
  const name = closest(first, names);
  const rest = line.slice(first.length).trim();
  if (!name || !rest) return name;
  const fits =
    name === 'echo' ||
    (name === 'man' && Object.hasOwn(commands, rest.toLowerCase())) ||
    (name === 'theme' && isTheme(rest.toLowerCase())) ||
    (name === 'art' && isArt(rest.toLowerCase())) ||
    (name === 'play' && isGame(rest.toLowerCase())) ||
    (/^(ls|cat|cd|tree)$/.test(name) &&
      /^(\S*[./~]\S*|-\w+|[A-Z]\S*)/.test(rest));
  return fits ? name : null;
}

/** Whether a finished command may be kept after the page closes. Text for
 * echo and say, and values nothing recognizes, stay in memory. */
export function durable({ command, arg }: Call) {
  const value = arg.trim().toLowerCase();
  if (command === 'echo' || command === 'say') return false;
  if (!value) return true;
  if (command === 'man')
    return value === 'essa' || Object.hasOwn(commands, value);
  if (command === 'theme') return isTheme(value);
  if (command === 'art') return isArt(value);
  if (command === 'play') return isGame(value);
  return true;
}
