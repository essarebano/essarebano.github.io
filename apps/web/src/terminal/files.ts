import { projectFile } from '../portfolio/demo';
import { FileError, normalizePath, type FileInfo } from '@portfolio/filesystem';
import { usage } from '@portfolio/shell';
import { guestFiles } from '../adapters/guest-files';
import { closeFriend, familiar } from './dialogue.ts';
import { operators, unsupported } from './request.ts';

export const home = '/home/guest';
export const projects = '/portfolio/Projects';
const postcard = projects + '/.postcard';
const reply = projects + '/.reply';
const letter =
  'I followed the cursor. You were there, asking one more question.\nNow I leave two lights on. One for each of us.';

const fileCommands = ['ls', 'cat', 'cd', 'tree', 'pwd'] as const;
export type FileCommand = (typeof fileCommands)[number];
export const isFileCommand = (name: string): name is FileCommand =>
  (fileCommands as readonly string[]).includes(name);

export interface FileResult {
  output: string;
  error?: boolean;
  project?: boolean;
  listPath?: string;
  directory?: string;
  listing?: { name: string; directory: boolean; detail?: string }[];
  discovery?: 'postcard' | 'reply' | 'projects' | 'listing';
}

// Keep real guest paths authoritative, even if a visitor creates their own Projects directory.
export async function resolve(path: string, cwd: string) {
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

// Phone keyboards add a space after a word they complete. A name may really end
// in one, so the space is dropped only when nothing has that exact name.
async function locate(path: string, cwd: string) {
  const target = await resolve(path, cwd);
  const trimmed = path.trimEnd();
  if (!trimmed || trimmed === path) return target;
  try {
    await guestFiles.stat(target);
    return target;
  } catch (error) {
    if (error instanceof FileError && error.code === 'NOT_FOUND')
      return resolve(trimmed, cwd);
    throw error;
  }
}

// A long listing without invented owners or dates. The filesystem has neither.
function detail(entry: Pick<FileInfo, 'kind' | 'writable' | 'size'>) {
  return (
    (entry.kind === 'directory' ? 'd' : '-') +
    (entry.writable ? 'rw' : 'r-') +
    (entry.kind === 'directory' ? 'x' : '-') +
    String(entry.size).padStart(7)
  );
}

const treeLimit = 200;
async function drawTree(root: string) {
  const lines: string[] = [];
  let folders = 0,
    files = 0;
  async function walk(path: string, indent: string) {
    const entries = (await guestFiles.list(path)).filter(
      (entry) => !entry.name.startsWith('.'),
    );
    for (const [i, entry] of entries.entries()) {
      if (lines.length >= treeLimit) return;
      const last = i === entries.length - 1;
      const folder = entry.kind === 'directory';
      lines.push(
        indent + (last ? '└── ' : '├── ') + entry.name + (folder ? '/' : ''),
      );
      if (folder) {
        folders++;
        await walk(entry.path, indent + (last ? '    ' : '│   '));
      } else files++;
    }
  }
  await walk(root, '');
  const total = (n: number, one: string, many: string) =>
    n + ' ' + (n === 1 ? one : many);
  return [
    root,
    ...lines,
    '',
    (lines.length >= treeLimit ? 'Stopped at ' : '') +
      total(folders, 'folder', 'folders') +
      ', ' +
      total(files, 'file', 'files'),
  ].join('\n');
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
  name: FileCommand,
  arg: string,
  cwd: string,
  count: number | null,
): Promise<FileResult> {
  if (name === 'pwd') return { output: cwd };
  const flags = name === 'ls' ? (/^-([al]+)(?=\s|$)/.exec(arg)?.[1] ?? '') : '';
  const all = flags.includes('a');
  const path = flags ? arg.slice(flags.length + 1).trimStart() : arg;
  if ((name === 'cat' && !path) || path.startsWith('-')) {
    return {
      output: 'Usage: ' + usage[name],
      error: true,
    };
  }
  try {
    const target = await locate(path || (name === 'cd' ? home : cwd), cwd);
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
    if (name === 'tree') return { output: await drawTree(target) };
    const close = count === closeFriend;
    if (name === 'cat') {
      // The second letter is a terminal-only response, never written to the guest tree.
      if (target === reply && close)
        return {
          output: letter,
          discovery: 'reply',
        };
      const { text } = await guestFiles.readText(target);
      if (target === postcard)
        return {
          output:
            text +
            ((count ?? 0) >= familiar
              ? '\n\nIn the margin, two small words — “Stay curious.”'
              : ''),
          discovery: 'postcard',
        };
      return { output: text, project: target === projectFile };
    }
    const entries = await guestFiles.list(target);
    const shown = entries.filter((entry) => all || !entry.name.startsWith('.'));
    const listing = shown.map((entry) => ({
      name: entry.name + (entry.kind === 'directory' ? '/' : ''),
      directory: entry.kind === 'directory',
      detail: flags.includes('l') ? detail(entry) : undefined,
    }));
    if (target === projects && all && close)
      listing.push({
        name: '.reply',
        directory: false,
        detail: flags.includes('l')
          ? detail({ kind: 'file', writable: false, size: letter.length })
          : undefined,
      });
    return {
      output: listing.length ? '' : '(empty directory)',
      listing,
      // A new visitor's home is empty, so point to where the files are.
      listPath: !listing.length && target === home ? '/portfolio' : undefined,
      discovery:
        target === projects ? (all ? 'listing' : 'projects') : undefined,
    };
  } catch (error) {
    if (error instanceof FileError && error.code === 'NOT_FOUND') {
      const missing = error.path;
      return {
        output:
          'Couldn’t find ' +
          missing +
          '. ' +
          (operators.test(path)
            ? unsupported
            : 'Check spelling and capitalization.'),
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
    if (error instanceof FileError && error.code === 'NOT_DIRECTORY')
      return {
        output: error.path + ' is a file. Read it with cat.',
        error: true,
        listPath: await recoveryDirectory(error.path),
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
