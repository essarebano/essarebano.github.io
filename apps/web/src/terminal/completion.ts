import { commonPrefix } from '@portfolio/shell';
import { guestFiles } from '../adapters/guest-files';
import { resolve } from './files';

export interface Completion {
  /** Complete replacements for the prompt. */
  lines: string[];
  /** What to show for each one. */
  labels: string[];
  /** The longest text every option shares. */
  shared: string;
}

function complete(before: string, typed: string, words: readonly string[]) {
  const labels = words.filter((word) => word.startsWith(typed));
  const lines = labels.map((label) => before + label);
  return { lines, labels, shared: commonPrefix(lines) };
}

/** Options for a command name or a fixed argument. Null means it needs a path. */
export function completeWord(
  input: string,
  names: readonly string[],
  values: Readonly<Record<string, readonly string[]>>,
): Completion | null {
  const line = input.trimStart();
  const [name] = line.split(/\s/, 1);
  if (name === line) return complete('', name.toLowerCase(), names);
  const command = name.toLowerCase();
  if (/^(ls|cat|cd|tree|ll|la)$/.test(command)) return null;
  const words = Object.hasOwn(values, command) ? values[command] : [];
  return complete(
    name + ' ',
    line.slice(name.length).trimStart().toLowerCase(),
    words,
  );
}

export async function completePath(
  input: string,
  cwd: string,
): Promise<Completion> {
  const line = input.trimStart();
  const [, before, path] = /^(\S+\s+(?:-[al]+\s+)?)(.*)$/s.exec(line) ?? [
    '',
    line,
    '',
  ];
  const slash = path.lastIndexOf('/') + 1;
  const folder = path.slice(0, slash);
  const typed = path.slice(slash);
  try {
    const target = await resolve(folder || cwd, cwd);
    const entries = await guestFiles.list(target);
    const names = entries
      .filter(
        (entry) =>
          (typed.startsWith('.') || !entry.name.startsWith('.')) &&
          (entry.kind === 'directory' || !/^(cd|tree)\s/i.test(line)),
      )
      .map((entry) => entry.name + (entry.kind === 'directory' ? '/' : ''));
    return complete(before + folder, typed, names);
  } catch {
    return { lines: [], labels: [], shared: '' };
  }
}

/** The gray text after the cursor, from recent input and then command names. */
export function suggest(
  input: string,
  history: readonly string[],
  names: readonly string[],
) {
  if (!input.trim()) return '';
  const recent = history
    .filter((entry) => entry.length > input.length && entry.startsWith(input))
    .at(-1);
  if (recent) return recent.slice(input.length);
  const matches = names.filter((name) => name.startsWith(input));
  return matches.length === 1 ? matches[0].slice(input.length) : '';
}
