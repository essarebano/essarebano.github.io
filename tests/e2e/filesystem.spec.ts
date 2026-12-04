import { expect, test } from '@playwright/test';

test('lists mounts and reads case-sensitive virtual files in Terminal', async ({
  page,
}) => {
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const run = page.getByRole('button', { name: /^Run/ });
  const output = page.getByRole('log');
  for (const [command, expected] of [
    ['LS /', 'home/\nportfolio/\nsystem/\ntmp/'],
    [
      'cat /portfolio/README.txt',
      'Portfolio OS\nhttps://github.com/essarebano/essarebano.github.io',
    ],
    ['cat /portfolio/readme.txt', 'NOT_FOUND: /portfolio/readme.txt'],
    ['ls', '(empty directory)'],
    ['cat', 'Usage: cat path'],
  ]) {
    await input.fill(command);
    await run.click();
    await expect(output.locator('.output').last()).toHaveText(expected);
  }
});

test('keeps read-only files available when guest database access fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('guest storage is blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/terminal.html');
  await page
    .getByRole('textbox', { name: 'Terminal command' })
    .fill('ls /system');
  await page.getByRole('button', { name: /^Run/ }).click();
  await expect(page.getByRole('log')).toContainText('version.txt');
  await expect(page.getByRole('status')).toContainText(
    'Guest file storage is unavailable',
  );
});

test('reads the same saved guest file after a new Terminal session', async ({
  page,
}) => {
  await page.goto('/terminal.html');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  const run = page.getByRole('button', { name: /^Run/ });
  await input.fill('ls');
  await run.click();
  await expect(page.getByRole('log')).toContainText('(empty directory)');

  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('portfolio.guest-files', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('files', 'readwrite');
          transaction.onabort = () => {
            database.close();
            reject(transaction.error);
          };
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.objectStore('files').put(
            {
              version: 1,
              revision: 'seed',
              nodes: [
                [
                  '/home/guest/Project Notes.txt ',
                  {
                    kind: 'file',
                    revision: 'file-1',
                    text: '<em>Saved notes</em>',
                  },
                ],
              ],
            },
            'guest',
          );
        };
      }),
  );

  for (const path of ['/terminal.html', '/']) {
    await page.goto(path);
    if (path === '/')
      await page.getByRole('button', { name: 'Terminal', exact: true }).click();
    await input.fill('cat ~/Project Notes.txt ');
    await run.click();
    const log = page.getByRole('log');
    await expect(log).toContainText('<em>Saved notes</em>');
    await expect(log.locator('em')).toHaveCount(0);
  }
});
