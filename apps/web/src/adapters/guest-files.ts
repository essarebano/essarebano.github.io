import { demoProject } from '../portfolio/data';
import { projectFile } from '../portfolio/demo';
import {
  createFilesystem,
  snapshotRevision,
  type GuestStorage,
} from '@portfolio/filesystem';
import { version } from '../../../../package.json';

const databaseName = 'portfolio.guest-files';
const storeName = 'files';
const snapshotKey = 'guest';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Guest database is blocked'));
    };
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  request: (store: IDBObjectStore, result: (value: T) => void) => void,
) {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      let value: T;
      transaction.onabort = () => reject(transaction.error);
      transaction.oncomplete = () => resolve(value);
      request(transaction.objectStore(storeName), (result) => {
        value = result;
      });
    });
  } finally {
    database.close();
  }
}

const storage: GuestStorage = {
  read() {
    return transact<unknown>('readonly', (store, result) => {
      const read = store.get(snapshotKey);
      read.onsuccess = () => result(read.result);
    });
  },
  replace(expected, next) {
    return transact<boolean>('readwrite', (store, result) => {
      const read = store.get(snapshotKey);
      read.onsuccess = () => {
        const current: unknown = read.result;
        if (
          (current !== undefined && snapshotRevision(current) === null) ||
          snapshotRevision(current) !== expected
        ) {
          result(false);
          return;
        }
        store.put(next, snapshotKey);
        result(true);
      };
    });
  },
};

export const guestFiles = createFilesystem({
  storage,
  trusted: {
    [projectFile]:
      demoProject.title +
      '\n' +
      demoProject.summary +
      '\n/projects/portfolio-os/',
    '/portfolio/Projects/.postcard':
      'I left a little light on in the last window.\nIf you ever get lost, follow the blinking cursor home.\nOpen in Terminal with cat /portfolio/Projects/.postcard',
    '/system/version.txt': version + '\n',
    '/portfolio/README.txt':
      'Portfolio OS\nhttps://github.com/essarebano/essarebano.github.io\n',
  },
});
