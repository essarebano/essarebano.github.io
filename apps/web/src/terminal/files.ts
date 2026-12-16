import { projectFile } from '../portfolio/demo';
import { FileError, normalizePath } from '@portfolio/filesystem';
import { guestFiles } from '../adapters/guest-files';

export const home = '/home/guest';
export const projects = '/portfolio/Projects';
const postcard = projects + '/.postcard';
const reply = projects + '/.reply';

export interface FileResult {
  output: string;
  error?: boolean;
  project?: boolean;
  listPath?: string;
  directory?: string;
  discovery?: 'postcard' | 'reply' | 'projects' | 'listing';
}

// Keep real guest paths authoritative, even if a visitor creates their own Projects directory.
async function resolve(path: string, cwd: string) {
  const target = normalizePath(path, cwd);
  if (cwd === home && (path === 'Projects' || path.startsWith('Projects/'))) {
    try {
      await guestFiles.stat(home + '/Projects');
    } catch (error) {
      if (error instanceof FileError && error.code === 'NOT_FOUND')
        return normalizePath(path, '/portfolio');
      throw error;
    }
  }
  return target;
}

async function recoveryDirectory(path: string) {
  const parent = path.slice(0, path.lastIndexOf('/')) || '/';
  // Keep generated commands within the input and persisted history limit.
  if (('ls ' + parent).length <= 160) {
    try {
      if ((await guestFiles.stat(parent)).kind === 'directory') return parent;
    } catch {
      // The requested parent can itself be missing. The root always exists.
    }
  }
  return '/';
}

export async function fileCommand(
  name: string,
  arg: string,
  cwd: string,
  count: number | null,
): Promise<FileResult> {
  if (name === 'pwd') return { output: cwd };
  const all = name === 'ls' && (arg === '-a' || arg.startsWith('-a '));
  const path = all ? arg.slice(2).trimStart() : arg;
  if ((name === 'cat' && !path) || path.startsWith('-')) {
    return {
      output:
        'Usage: ' +
        (name === 'ls'
          ? 'ls [-a] [path]'
          : name === 'cd'
            ? 'cd [path]'
            : 'cat path'),
      error: true,
    };
  }
  try {
    const target = await resolve(path || (name === 'cd' ? home : cwd), cwd);
    if (name === 'cd') {
      const node = await guestFiles.stat(target);
      if (node.kind !== 'directory')
        return { output: 'Not a directory: ' + path, error: true };
      return {
        output: target,
        directory: target,
        discovery: target === projects ? 'projects' : undefined,
      };
    }
    const close = count === 7;
    if (name === 'cat') {
      // The second letter is a terminal-only response, never written to the guest tree.
      if (target === reply && close)
        return {
          output:
            'I followed the cursor. You were there, asking one more question.\nNow I leave two lights on. One for each of us.',
          discovery: 'reply',
        };
      const { text } = await guestFiles.readText(target);
      if (target === postcard)
        return {
          output:
            text +
            ((count ?? 0) >= 3
              ? '\n\nIn the margin, two small words — “Stay curious.”'
              : ''),
          discovery: 'postcard',
        };
      return { output: text, project: target === projectFile };
    }
    const entries = await guestFiles.list(target);
    const names = entries
      .filter((entry) => all || !entry.name.startsWith('.'))
      .map((entry) => entry.name + (entry.kind === 'directory' ? '/' : ''));
    if (target === projects && all && close) names.push('.reply');
    return {
      output: names.join('\n') || '(empty directory)',
      discovery:
        target === projects ? (all ? 'listing' : 'projects') : undefined,
    };
  } catch (error) {
    if (error instanceof FileError && error.code === 'NOT_FOUND') {
      const missing = error.path;
      return {
        output:
          'Couldn’t find ' + missing + '. Check spelling and capitalization.',
        error: true,
        listPath: await recoveryDirectory(missing),
      };
    }
    if (error instanceof FileError && error.code === 'IS_DIRECTORY')
      return {
        output: error.path + ' is a folder. List its files to choose one.',
        error: true,
        listPath: await recoveryDirectory(error.path + '/'),
      };
    return {
      output:
        error instanceof FileError
          ? error.message
          : 'Could not read the virtual filesystem.',
      error: true,
    };
  }
}
