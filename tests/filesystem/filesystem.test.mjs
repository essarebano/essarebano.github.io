import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createFilesystem,
  normalizePath,
} from '../../packages/filesystem/src/index.ts';

function makeStorage(snapshot) {
  return {
    snapshot,
    failure: false,
    async read() {
      return structuredClone(this.snapshot);
    },
    async replace(expected, next) {
      if (this.failure) throw new Error('QuotaExceededError');
      if ((this.snapshot?.revision ?? null) !== expected) return false;
      this.snapshot = structuredClone(next);
      return true;
    },
  };
}

test('normalizes paths before checking protected mounts and preserves file name case', async () => {
  const fs = createFilesystem({
    trusted: { '/portfolio/Notes.txt': 'public' },
  });
  assert.equal(normalizePath('//../../'), '/');
  assert.equal(normalizePath('~/Reports/../Work.txt'), '/home/guest/Work.txt');
  assert.equal(
    normalizePath('../system/version.txt', '/tmp'),
    '/system/version.txt',
  );
  await assert.rejects(fs.stat('a\0b'), { code: 'INVALID_PATH' });
  await assert.rejects(fs.stat('a'.repeat(256)), { code: 'INVALID_PATH' });
  assert.equal((await fs.readText('/portfolio/Notes.txt')).text, 'public');
  await assert.rejects(fs.readText('/portfolio/notes.txt'), {
    code: 'NOT_FOUND',
  });
  await assert.rejects(fs.writeText('~/../../portfolio/Notes.txt', 'private'), {
    code: 'READ_ONLY',
  });
  await assert.rejects(fs.remove('/tmp', { recursive: true }), {
    code: 'READ_ONLY',
  });
  await assert.rejects(fs.move('/home/guest', '/tmp/home'), {
    code: 'READ_ONLY',
  });
  await assert.rejects(fs.copy('/', '/tmp/everything'), {
    code: 'INVALID_PATH',
  });
  assert.deepEqual(
    (await fs.list('/')).map(({ name }) => name),
    ['home', 'portfolio', 'system', 'tmp'],
  );
});

test('reads, appends, copies, moves and removes only explicit subtrees', async () => {
  const fs = createFilesystem();
  const changes = [];
  const unsubscribe = fs.subscribe((change) => changes.push(change));
  await fs.mkdir('work');
  const first = await fs.writeText('work/Notes.txt', 'First');
  await fs.writeText('work/Notes.txt', '\nSecond', {
    append: true,
    expectedRevision: first.revision,
  });
  assert.equal((await fs.readText('work/Notes.txt')).text, 'First\nSecond');
  assert.equal((await fs.stat('work/Notes.txt')).size, 12);
  await assert.rejects(fs.list('work/Notes.txt'), { code: 'NOT_DIRECTORY' });
  await assert.rejects(fs.readText('work'), { code: 'IS_DIRECTORY' });
  await assert.rejects(fs.move('work', 'work/child'), { code: 'INVALID_PATH' });
  await assert.rejects(fs.copy('work/Notes.txt', 'work', { overwrite: true }), {
    code: 'INVALID_PATH',
  });
  await fs.copy('work', '/tmp/work');
  await assert.rejects(fs.copy('work', '/tmp/work'), { code: 'EXISTS' });
  await assert.rejects(fs.move('work', '/tmp/work', { overwrite: true }), {
    code: 'EXISTS',
  });
  await assert.rejects(
    fs.copy('work/Notes.txt', '/tmp/work', { overwrite: true }),
    {
      code: 'IS_DIRECTORY',
    },
  );
  await fs.remove('/tmp/work', { recursive: true });
  await fs.mkdir('/tmp/work');
  await fs.move('work', '/tmp/work', { overwrite: true });
  assert.equal(
    (await fs.readText('/tmp/work/Notes.txt')).text,
    'First\nSecond',
  );
  await assert.rejects(fs.stat('work'), { code: 'NOT_FOUND' });
  await assert.rejects(fs.remove('/tmp/work'), { code: 'EXISTS' });
  assert.equal(changes.length, 7);
  await fs.remove('/tmp/work', { recursive: true });
  assert.equal(changes.length, 8);
  unsubscribe();
  await fs.mkdir('/tmp/ignored');
  assert.equal(changes.length, 8);
});

test('keeps writes atomic across sessions and detects stale file revisions', async () => {
  const storage = makeStorage();
  const first = createFilesystem({ storage });
  const second = createFilesystem({ storage });
  const write = await first.writeText('Notes.txt', 'one', {
    expectedRevision: null,
  });
  assert.equal(write.persistence, 'durable');
  await first.writeText('/tmp/scratch', 'scratch');
  const results = await Promise.allSettled([
    first.writeText('Notes.txt', 'two', { expectedRevision: write.revision }),
    second.writeText('Notes.txt', 'three', {
      expectedRevision: write.revision,
    }),
  ]);
  assert.equal(
    results.filter(({ status }) => status === 'fulfilled').length,
    1,
  );
  assert.equal(
    results.find(({ status }) => status === 'rejected').reason.code,
    'CONFLICT',
  );
  await assert.rejects(
    second.writeText('Notes.txt', 'stale', {
      expectedRevision: write.revision,
    }),
    {
      code: 'CONFLICT',
    },
  );
  const reopened = createFilesystem({ storage });
  assert.equal(
    (await reopened.readText('Notes.txt')).text,
    (await first.readText('Notes.txt')).text,
  );
  await assert.rejects(reopened.stat('/tmp/scratch'), { code: 'NOT_FOUND' });
});

test('preserves durable guest bytes on corruption and failed commits', async () => {
  const storage = makeStorage();
  const fs = createFilesystem({ storage });
  const initial = await fs.writeText('Notes.txt', 'durable');
  const events = [];
  fs.subscribeToStorage(() => events.push('storage'));
  fs.subscribe((change) => events.push(change.persistence));
  storage.failure = true;
  const failed = await fs.writeText('Notes.txt', 'session', {
    expectedRevision: initial.revision,
  });
  assert.equal(failed.persistence, 'session');
  assert.equal(fs.isMemoryOnly(), true);
  assert.equal((await fs.readText('Notes.txt')).text, 'session');
  assert.equal(
    (await createFilesystem({ storage }).readText('Notes.txt')).text,
    'durable',
  );
  assert.deepEqual(events, ['storage', 'session']);

  const corrupt = {
    version: 1,
    revision: 'old',
    nodes: [['/system/prefs', { kind: 'file', text: 'unsafe' }]],
  };
  const badStorage = makeStorage(corrupt);
  const recovered = createFilesystem({ storage: badStorage });
  assert.equal(
    (await recovered.writeText('Recovery.txt', 'usable')).persistence,
    'session',
  );
  assert.deepEqual(badStorage.snapshot, corrupt);
});

test('loads the pre-revision format and migrates it on the next durable write', async () => {
  const storage = makeStorage({
    version: 0,
    revision: 'legacy',
    nodes: [['/home/guest/Notes.txt', { kind: 'file', text: 'prior' }]],
  });
  const fs = createFilesystem({ storage });
  const old = await fs.readText('Notes.txt');
  await fs.writeText('Notes.txt', 'updated', {
    expectedRevision: old.revision,
  });
  assert.equal(storage.snapshot.version, 1);
  assert.equal(
    (await createFilesystem({ storage }).readText('Notes.txt')).text,
    'updated',
  );
});

test('rejects per-file, total and node quota violations before writing', async () => {
  const fs = createFilesystem();
  const full = 'é'.repeat(512 * 1024);
  await assert.rejects(fs.writeText('too-large', full + 'a'), {
    code: 'QUOTA',
  });
  for (let i = 0; i < 10; i++) await fs.writeText('file' + i, full);
  await assert.rejects(fs.writeText('/tmp/extra', 'x'), { code: 'QUOTA' });
  assert.equal((await fs.list('/tmp')).length, 0);
  assert.equal((await fs.list()).length, 10);

  const nodes = createFilesystem();
  for (let i = 0; i < 1000; i++) await nodes.mkdir('dir' + i);
  await assert.rejects(nodes.mkdir('/tmp/overflow'), { code: 'QUOTA' });
  assert.equal((await nodes.list()).length, 1000);
});

test('keeps the previous valid tree when a newer guest snapshot conflicts with the local temp budget', async () => {
  const storage = makeStorage();
  const original = createFilesystem({ storage });
  const other = createFilesystem({ storage });
  const full = 'x'.repeat(1024 * 1024);
  await original.writeText('/tmp/work', full);
  for (let index = 0; index < 10; index++) {
    await other.writeText('file' + index, full);
  }

  assert.equal((await original.list()).length, 0);
  assert.equal(original.isMemoryOnly(), true);
  assert.equal((await original.stat('/tmp/work')).size, full.length);
  assert.equal((await original.remove('/tmp/work')).persistence, 'session');
  assert.equal((await other.list()).length, 10);
});

test('copies options before an operation enters the queue', async () => {
  const fs = createFilesystem();
  await fs.mkdir('dir');
  const { revision } = await fs.writeText('dir/note', 'original');
  const remove = { recursive: false };
  const removal = fs.remove('dir', remove);
  remove.recursive = true;
  await assert.rejects(removal, { code: 'EXISTS' });

  const transfer = { overwrite: false };
  await fs.writeText('/tmp/copy', 'existing');
  const copy = fs.copy('dir/note', '/tmp/copy', transfer);
  transfer.overwrite = true;
  await assert.rejects(copy, { code: 'EXISTS' });

  const update = { expectedRevision: 'stale' };
  const writing = fs.writeText('dir/note', 'new', update);
  update.expectedRevision = revision;
  await assert.rejects(writing, { code: 'CONFLICT' });
  assert.equal((await fs.readText('dir/note')).text, 'original');
});

test('reports temp moves as session-only and keeps change events immutable', async () => {
  const storage = makeStorage();
  const fs = createFilesystem({ storage });
  await fs.writeText('Note.txt', 'saved');
  fs.subscribe((change) => {
    assert.equal(Reflect.set(change, 'persistence', 'durable'), false);
    assert.equal(Reflect.set(change.paths, '0', '/home/guest/other'), false);
  });
  const moved = await fs.move('Note.txt', '/tmp/Note.txt');
  assert.deepEqual(moved, {
    paths: ['/home/guest/Note.txt', '/tmp/Note.txt'],
    persistence: 'session',
  });
  const reopened = createFilesystem({ storage });
  await assert.rejects(reopened.readText('Note.txt'), { code: 'NOT_FOUND' });
  await assert.rejects(reopened.readText('/tmp/Note.txt'), {
    code: 'NOT_FOUND',
  });
});

test('counts Unicode characters in path segments', async () => {
  const fs = createFilesystem();
  const name = '🧪'.repeat(255);
  const entry = await fs.writeText(name, 'bounded');
  assert.equal((await fs.stat(name)).revision, entry.revision);
  await assert.rejects(fs.writeText(name + '🧪', 'overflow'), {
    code: 'INVALID_PATH',
  });
});

test('notifies active subscribers once when a different session commits a new snapshot', async () => {
  const storage = makeStorage();
  const browser = createFilesystem({ storage });
  const other = createFilesystem({ storage });
  const events = [];
  browser.subscribe((change) => events.push(change));
  assert.equal((await browser.list()).length, 0);
  await other.writeText('cross-tab.txt', 'from a competing writer');
  assert.equal(
    (await browser.readText('cross-tab.txt')).text,
    'from a competing writer',
  );
  await browser.list();
  assert.deepEqual(events, [
    { paths: ['/home/guest'], persistence: 'durable' },
  ]);
});
