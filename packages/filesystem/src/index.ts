const home = '/home/guest';
const temporary = '/tmp';
const mounts = ['/', '/home', home, temporary, '/system', '/portfolio'];
const maxFileBytes = 1024 * 1024;
const maxTotalBytes = 10 * maxFileBytes;
const maxNodes = 1000;
const encoder = new TextEncoder();

type FileErrorCode =
  | 'NOT_FOUND'
  | 'EXISTS'
  | 'NOT_DIRECTORY'
  | 'IS_DIRECTORY'
  | 'READ_ONLY'
  | 'INVALID_PATH'
  | 'QUOTA'
  | 'CONFLICT';

export class FileError extends Error {
  readonly code: FileErrorCode;
  readonly path: string;

  constructor(code: FileErrorCode, path: string) {
    super(code + ': ' + path);
    this.name = 'FileError';
    this.code = code;
    this.path = path;
  }
}

type FileNode =
  | { kind: 'directory'; revision: string }
  | { kind: 'file'; revision: string; text: string };

export interface GuestSnapshot {
  version: 1;
  revision: string;
  nodes: [string, FileNode][];
}

export interface GuestStorage {
  read(): Promise<unknown>;
  replace(expected: string | null, next: GuestSnapshot): Promise<boolean>;
}

export interface FileInfo {
  path: string;
  name: string;
  kind: FileNode['kind'];
  revision: string;
  size: number;
  writable: boolean;
}

interface WriteOptions {
  append?: boolean;
  expectedRevision?: string | null;
}

interface TransferOptions {
  overwrite?: boolean;
}

type Change = Readonly<{
  paths: readonly string[];
  persistence: 'durable' | 'session';
}>;

function under(path: string, root: string) {
  return path === root || path.startsWith(root === '/' ? root : root + '/');
}

function parent(path: string) {
  return path.slice(0, path.lastIndexOf('/')) || '/';
}

export function normalizePath(path: string, cwd = home) {
  if (!path || path.includes('\0')) throw new FileError('INVALID_PATH', path);
  const absolute =
    path === '~' || path.startsWith('~/')
      ? home + path.slice(1)
      : path.startsWith('/')
        ? path
        : cwd + '/' + path;
  const segments: string[] = [];
  for (const segment of absolute.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') segments.pop();
    else {
      if (
        segment.includes('\0') ||
        (segment.length > 255 && [...segment].length > 255)
      ) {
        throw new FileError('INVALID_PATH', path);
      }
      segments.push(segment);
    }
  }
  return '/' + segments.join('/');
}

function writable(path: string) {
  return (
    (path !== home && under(path, home)) ||
    (path !== temporary && under(path, temporary))
  );
}

function requireWritable(path: string) {
  if (!writable(path)) throw new FileError('READ_ONLY', path);
}

function get(nodes: Map<string, FileNode>, path: string) {
  const node = nodes.get(path);
  if (!node) throw new FileError('NOT_FOUND', path);
  return node;
}

function requireDirectory(nodes: Map<string, FileNode>, path: string) {
  if (get(nodes, path).kind !== 'directory') {
    throw new FileError('NOT_DIRECTORY', path);
  }
}

function checkQuota(nodes: Map<string, FileNode>) {
  let totalBytes = 0;
  let count = 0;
  for (const [path, node] of nodes) {
    if (!writable(path)) continue;
    count++;
    if (count > maxNodes) throw new FileError('QUOTA', path);
    if (node.kind === 'file') {
      if (node.text.length > maxFileBytes) throw new FileError('QUOTA', path);
      const bytes = encoder.encode(node.text).length;
      totalBytes += bytes;
      if (bytes > maxFileBytes || totalBytes > maxTotalBytes) {
        throw new FileError('QUOTA', path);
      }
    }
  }
}

function info(path: string, node: FileNode): FileInfo {
  return {
    path,
    name: path.slice(path.lastIndexOf('/') + 1) || '/',
    kind: node.kind,
    revision: node.revision,
    size: node.kind === 'file' ? encoder.encode(node.text).length : 0,
    writable: writable(path),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function snapshotRevision(value: unknown) {
  return isRecord(value) && typeof value.revision === 'string'
    ? value.revision
    : null;
}

function readSnapshot(raw: unknown): [string, Map<string, FileNode>] {
  if (
    !isRecord(raw) ||
    (raw.version !== 0 && raw.version !== 1) ||
    typeof raw.revision !== 'string' ||
    !raw.revision ||
    !Array.isArray(raw.nodes) ||
    raw.nodes.length > maxNodes
  ) {
    throw new Error('Invalid guest filesystem snapshot');
  }
  const nodes = new Map<string, FileNode>();
  for (const entry of raw.nodes) {
    if (!Array.isArray(entry) || entry.length !== 2) {
      throw new Error('Invalid guest filesystem entry');
    }
    const [path, node]: unknown[] = entry;
    if (
      typeof path !== 'string' ||
      normalizePath(path) !== path ||
      !under(path, home) ||
      path === home ||
      nodes.has(path) ||
      !isRecord(node)
    ) {
      throw new Error('Invalid guest filesystem entry');
    }
    // The pre-revision prototype stored only each node's kind and text.
    const revision =
      raw.version === 0 ? raw.revision + ':' + path : node.revision;
    if (typeof revision !== 'string' || !revision) {
      throw new Error('Invalid guest filesystem revision');
    }
    if (node.kind === 'directory')
      nodes.set(path, { kind: 'directory', revision });
    else if (node.kind === 'file' && typeof node.text === 'string') {
      nodes.set(path, { kind: 'file', revision, text: node.text });
    } else throw new Error('Invalid guest filesystem node');
  }
  for (const path of nodes.keys()) {
    const directory = parent(path);
    if (directory !== home && nodes.get(directory)?.kind !== 'directory') {
      throw new Error('Missing guest filesystem parent');
    }
  }
  checkQuota(nodes);
  return [raw.revision, nodes];
}

function seedNodes(trusted: Readonly<Record<string, string>>) {
  const nodes = new Map<string, FileNode>();
  for (const path of mounts)
    nodes.set(path, { kind: 'directory', revision: path });
  for (const [source, text] of Object.entries(trusted)) {
    const path = normalizePath(source, '/');
    if (
      !['/system', '/portfolio'].some(
        (root) => path !== root && under(path, root),
      )
    ) {
      throw new FileError('READ_ONLY', path);
    }
    for (let dir = parent(path); dir !== '/'; dir = parent(dir)) {
      if (!nodes.has(dir)) nodes.set(dir, { kind: 'directory', revision: dir });
      requireDirectory(nodes, dir);
    }
    if (nodes.has(path)) throw new FileError('EXISTS', path);
    nodes.set(path, { kind: 'file', revision: path, text });
  }
  return nodes;
}

export function createFilesystem({
  storage,
  trusted = {},
  createRevision = () => globalThis.crypto.randomUUID(),
}: {
  storage?: GuestStorage;
  trusted?: Readonly<Record<string, string>>;
  createRevision?: () => string;
} = {}) {
  let nodes = seedNodes(trusted);
  let revision: string | null = null;
  let pending = Promise.resolve();
  let memoryOnly = !storage;
  const listeners = new EventTarget();

  function fallBack() {
    if (memoryOnly) return;
    memoryOnly = true;
    listeners.dispatchEvent(new Event('storage'));
  }

  function publish(
    paths: readonly string[],
    persistence: Change['persistence'],
  ): Change {
    const update = Object.freeze({
      paths: Object.freeze([...paths]),
      persistence,
    });
    listeners.dispatchEvent(new CustomEvent('change', { detail: update }));
    return update;
  }

  async function refresh() {
    if (!storage || memoryOnly) return;
    try {
      const raw = await storage.read();
      if (raw === undefined) {
        if (revision !== null) throw new Error('Guest storage was removed');
        return;
      }
      const [loadedRevision, guest] = readSnapshot(raw);
      if (loadedRevision === revision) return;
      const next = new Map([
        ...[...nodes].filter(([path]) => path === home || !under(path, home)),
        ...guest,
      ]);
      checkQuota(next);
      nodes = next;
      revision = loadedRevision;
      publish([home], 'durable');
    } catch {
      fallBack();
    }
  }

  function queue<T>(run: () => Promise<T> | T) {
    const operation = pending.then(async () => {
      await refresh();
      return run();
    });
    pending = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }

  function change(
    paths: readonly string[],
    apply: (next: Map<string, FileNode>) => void,
  ) {
    return queue(async (): Promise<Change> => {
      const next = new Map(nodes);
      apply(next);
      checkQuota(next);
      const persistent = paths.some((path) => under(path, home));
      if (persistent && storage && !memoryOnly) {
        const nextRevision = createRevision();
        let written;
        try {
          written = await storage.replace(revision, {
            version: 1,
            revision: nextRevision,
            nodes: [...next].filter(
              ([path]) => path !== home && under(path, home),
            ),
          });
        } catch {
          fallBack();
        }
        if (written === false) throw new FileError('CONFLICT', paths[0]);
        if (written) revision = nextRevision;
      }
      nodes = next;
      return publish(
        paths,
        !memoryOnly && under(paths.at(-1) ?? '/', home) ? 'durable' : 'session',
      );
    });
  }

  function transfer(
    source: string,
    destination: string,
    move: boolean,
    options: TransferOptions,
  ) {
    const from = normalizePath(source);
    const to = normalizePath(destination);
    const { overwrite = false } = options;
    return change(move ? [from, to] : [to], (next) => {
      if (move) requireWritable(from);
      requireWritable(to);
      if (under(to, from) || under(from, to))
        throw new FileError('INVALID_PATH', to);
      const origin = get(next, from);
      requireDirectory(next, parent(to));
      const existing = next.get(to);
      if (existing) {
        if (!overwrite) throw new FileError('EXISTS', to);
        if (origin.kind !== existing.kind) {
          throw new FileError(
            existing.kind === 'directory' ? 'IS_DIRECTORY' : 'NOT_DIRECTORY',
            to,
          );
        }
        if (
          existing.kind === 'directory' &&
          [...next.keys()].some((path) => path !== to && under(path, to))
        ) {
          throw new FileError('EXISTS', to);
        }
      }
      for (const [path, node] of [...next]) {
        if (!under(path, from)) continue;
        next.set(to + path.slice(from.length), {
          ...node,
          revision: createRevision(),
        });
        if (move) next.delete(path);
      }
    });
  }

  return {
    async stat(path: string) {
      const target = normalizePath(path);
      return queue(() => info(target, get(nodes, target)));
    },
    async list(path = home) {
      const target = normalizePath(path);
      return queue(() => {
        requireDirectory(nodes, target);
        return [...nodes]
          .filter(([path]) => path !== target && parent(path) === target)
          .map(([path, node]) => info(path, node))
          .sort((a, b) => (a.name < b.name ? -1 : a.name === b.name ? 0 : 1));
      });
    },
    async readText(path: string) {
      const target = normalizePath(path);
      return queue(() => {
        const node = get(nodes, target);
        if (node.kind === 'directory')
          throw new FileError('IS_DIRECTORY', target);
        return { text: node.text, revision: node.revision };
      });
    },
    async writeText(
      path: string,
      text: string,
      { append = false, expectedRevision }: WriteOptions = {},
    ) {
      const target = normalizePath(path);
      const nextRevision = createRevision();
      const update = await change([target], (next) => {
        requireWritable(target);
        requireDirectory(next, parent(target));
        const current = next.get(target);
        if (current?.kind === 'directory')
          throw new FileError('IS_DIRECTORY', target);
        if (
          expectedRevision !== undefined &&
          (current?.revision ?? null) !== expectedRevision
        ) {
          throw new FileError('CONFLICT', target);
        }
        next.set(target, {
          kind: 'file',
          text: append ? (current?.text ?? '') + text : text,
          revision: nextRevision,
        });
      });
      return { revision: nextRevision, persistence: update.persistence };
    },
    async mkdir(path: string) {
      const target = normalizePath(path);
      return change([target], (next) => {
        requireWritable(target);
        requireDirectory(next, parent(target));
        if (next.has(target)) throw new FileError('EXISTS', target);
        next.set(target, { kind: 'directory', revision: createRevision() });
      });
    },
    async remove(path: string, { recursive = false } = {}) {
      const target = normalizePath(path);
      return change([target], (next) => {
        requireWritable(target);
        get(next, target);
        for (const path of next.keys()) {
          if (!under(path, target)) continue;
          if (path !== target && !recursive) {
            throw new FileError('EXISTS', target);
          }
          next.delete(path);
        }
      });
    },
    async copy(
      source: string,
      destination: string,
      options: TransferOptions = {},
    ) {
      return transfer(source, destination, false, options);
    },
    async move(
      source: string,
      destination: string,
      options: TransferOptions = {},
    ) {
      return transfer(source, destination, true, options);
    },
    resetGuest() {
      return change([temporary, home], (next) => {
        for (const path of next.keys()) if (writable(path)) next.delete(path);
      });
    },
    isMemoryOnly: () => memoryOnly,
    subscribeToStorage(listener: () => void) {
      listeners.addEventListener('storage', listener);
      return () => listeners.removeEventListener('storage', listener);
    },
    subscribe(listener: (change: Change) => void) {
      const notify = (event: Event) =>
        listener((event as CustomEvent<Change>).detail);
      listeners.addEventListener('change', notify);
      return () => listeners.removeEventListener('change', notify);
    },
  };
}
