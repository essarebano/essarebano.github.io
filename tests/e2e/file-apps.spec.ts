import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { closeControl } from './close-app';

test.use({ reducedMotion: 'reduce' });

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const content = (page: Page) => page.getByRole('textbox', { name: 'Content' });
const filePath = (page: Page) =>
  page.getByRole('textbox', { name: 'File path' });
const editorStatus = (page: Page) =>
  page.locator('#window-editor').getByRole('status').first();
const explorerStatus = (page: Page) =>
  page.locator('#window-files').getByRole('status').first();
// A row is named by its file, then its size or kind.
const row = (page: Page, name: string) =>
  page.locator('#window-files li button').filter({
    has: page.getByText(name, { exact: true }),
  });
const discard = (page: Page) =>
  page.getByRole('dialog', { name: 'Discard unsaved changes?' });

/** Opens or raises an app from the launcher or the taskbar. */
async function show(page: Page, id: string) {
  const home = button(page, 'Home');
  if (await home.isVisible()) await home.click();
  const running = page.locator(`#switch-${id}`);
  if (await running.isVisible()) {
    // The active app's taskbar entry minimizes it.
    if (!(await running.getAttribute('aria-current'))) await running.click();
  } else await page.locator(`#launch-${id}`).click();
  await expect(page.locator(`#window-${id}`)).toBeVisible();
  await expect(page.locator(`#window-${id} .app-loading`)).toHaveCount(0);
}

const press = (info: TestInfo, target: ReturnType<typeof button>) =>
  info.project.name === 'touch' ? target.tap() : target.click();

type Node = [string, { kind: 'file' | 'directory'; text?: string }];

/** Replaces the saved files, as another tab would. */
async function seed(page: Page, nodes: Node[]) {
  await page.evaluate(
    (nodes) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('portfolio.guest-files', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('files');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('files', 'readwrite');
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          const revision = String(Math.random());
          transaction.objectStore('files').put(
            {
              version: 1,
              revision,
              nodes: nodes.map(([path, node]) => [
                path,
                { ...node, revision: revision + path },
              ]),
            },
            'guest',
          );
        };
      }),
    nodes,
  );
}

/** Keeps every file operation waiting until release() is called. */
async function holdStorage(page: Page) {
  await page.evaluate(() => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    Object.assign(window, { release });
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (...args) {
      const request = open.apply(this, args);
      let handler: ((event: Event) => void) | undefined;
      Object.defineProperty(request, 'onsuccess', {
        set: (value) => (handler = value),
      });
      request.addEventListener('success', (event) => {
        void held.then(() => handler?.call(request, event));
      });
      return request;
    };
  });
  return () =>
    page.evaluate(() =>
      (window as unknown as { release: () => void }).release(),
    );
}

async function newFile(page: Page, text: string, path?: string) {
  await show(page, 'editor');
  if (path) await filePath(page).fill(path);
  await content(page).fill(text);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/desktop.html');
});

test('a file saved in the editor shows in the explorer and reads in Terminal', async ({
  page,
}, info) => {
  const text = 'Read me in Terminal <b>as typed</b>';
  await press(info, page.locator('#launch-editor'));
  await filePath(page).fill('loop.txt');
  await content(page).fill(text);
  if (info.project.name === 'touch') await button(page, 'Save').tap();
  else await page.keyboard.press('Control+s');
  await expect(editorStatus(page)).toHaveText('Saved.');
  await expect(page.locator('#window-editor code')).toHaveText(
    '/home/guest/loop.txt',
  );

  await show(page, 'files');
  await expect(page.locator('#window-files code')).toHaveText(
    '/portfolio/Projects',
  );
  await expect(row(page, 'PortfolioOS.txt')).toHaveAccessibleName(
    /^PortfolioOS\.txt \d+ bytes, read-only$/,
  );
  // Terminal hides bundled dotfiles, so the explorer does too.
  await expect(row(page, '.postcard')).toHaveCount(0);
  await press(info, button(page, 'My files'));
  await expect(button(page, 'My files')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(row(page, 'loop.txt')).toHaveAccessibleName(
    `loop.txt ${text.length} bytes`,
  );

  await show(page, 'terminal');
  const input = page.getByRole('textbox', { name: 'Terminal command' });
  await input.fill('cat loop.txt');
  await input.press('Enter');
  const log = page.getByRole('log');
  await expect(log.locator('.output').last()).toHaveText(text);
  await expect(log.locator('b')).toHaveCount(0);

  await page.reload();
  await show(page, 'files');
  await press(info, button(page, 'My files'));
  await press(info, row(page, 'loop.txt'));
  await expect(content(page)).toHaveValue(text);
});

test('Ctrl or Cmd+S saves from the editor and is left alone elsewhere', async ({
  page,
}) => {
  await page.evaluate(() => {
    const seen: boolean[] = [];
    Object.assign(window, { seen });
    window.addEventListener('keydown', (event) => {
      if (event.key === 's' && (event.ctrlKey || event.metaKey))
        seen.push(event.defaultPrevented);
    });
  });
  const prevented = () =>
    page.evaluate(() =>
      (window as unknown as { seen: boolean[] }).seen.splice(0),
    );
  await newFile(page, 'first');
  await filePath(page).focus();
  await page.keyboard.press('Meta+s');
  await expect(editorStatus(page)).toHaveText('Saved.');
  // The path field is gone, so the text takes the keyboard.
  await expect(content(page)).toBeFocused();
  expect(await prevented()).toEqual([true]);

  await content(page).fill('second');
  await expect(editorStatus(page)).toHaveText('');
  // The shortcut also works from the window around the text.
  await page.locator('#window-editor').focus();
  await page.keyboard.press('Control+s');
  await expect(editorStatus(page)).toHaveText('Saved.');
  expect(await prevented()).toEqual([true]);

  await content(page).fill('unsaved');
  await show(page, 'terminal');
  await page.getByRole('textbox', { name: 'Terminal command' }).focus();
  await page.keyboard.press('Control+s');
  expect(await prevented()).toEqual([false]);
  await show(page, 'editor');
  await expect(editorStatus(page)).toHaveText('');
});

test('a taken name and a bundled file say why nothing was saved', async ({
  page,
}) => {
  await newFile(page, 'mine');
  await button(page, 'Save').press('Enter');
  await expect(editorStatus(page)).toHaveText('Saved.');
  await expect(button(page, 'Save')).toBeFocused();

  await show(page, 'files');
  await button(page, 'New file').click();
  await expect(filePath(page)).toHaveValue('/home/guest/Untitled.txt');
  await content(page).fill('second draft');
  await content(page).press('Control+s');
  await expect(editorStatus(page)).toHaveText(
    'Not saved. A file with that name already exists. Overwrite it or save a copy.',
  );
  const copy = page.getByRole('textbox', { name: 'Copy path' });
  await expect(copy).toBeFocused();
  await copy.fill('/home/guest/Untitled 2.txt');
  await button(page, 'Save copy').click();
  await expect(editorStatus(page)).toHaveText('Saved.');

  await show(page, 'files');
  await button(page, 'Project files').click();
  await row(page, 'PortfolioOS.txt').click();
  const editor = page.locator('#window-editor');
  await expect(editor).toContainText(
    'This file comes with the site. It is read-only.',
  );
  await expect(content(page)).toHaveValue(/engineering notes/);
  await expect(content(page)).not.toBeEditable();
  await expect(button(page, 'Save')).toHaveCount(0);
  await editor.focus();
  await page.keyboard.press('Control+s');
  await expect(editorStatus(page)).toHaveText(
    'Not saved. This file is read-only.',
  );

  // A folder that cannot hold files gives New file the visitor's own.
  await show(page, 'files');
  await button(page, 'New file').click();
  await expect(filePath(page)).toHaveValue('/home/guest/Untitled.txt');
  for (const [path, message] of [
    ['/system/no.txt', 'Not saved. Choose a path inside /home/guest.'],
    ['nowhere/no.txt', 'Not saved. That folder doesn’t exist. Check the path.'],
    ['', 'Not saved. Check the file path.'],
  ]) {
    await filePath(page).fill(path);
    await button(page, 'Save').click();
    await expect(editorStatus(page)).toHaveText(message);
  }
});

test('closing or replacing unsaved text asks in an in-page dialog', async ({
  page,
}, info) => {
  let prompts = 0;
  page.on('dialog', (dialog) => {
    prompts++;
    void dialog.dismiss();
  });
  await newFile(page, 'draft');
  const close = () => closeControl(page, 'Text editor');
  expect(
    await page.evaluate(
      () => !dispatchEvent(new Event('beforeunload', { cancelable: true })),
    ),
  ).toBe(true);

  for (const leave of ['Escape', 'Keep editing']) {
    if (leave === 'Escape') await (await close()).press('Enter');
    else await press(info, await close());
    const dialog = discard(page);
    await expect(dialog).toContainText('changes that aren’t saved');
    await expect(button(page, 'Keep editing')).toBeFocused();
    if (leave === 'Escape') {
      await page.keyboard.press('Escape');
      // On a tablet this size, Close is in a menu, which has gone.
      await expect(
        info.project.name === 'touch'
          ? button(page, 'Text editor menu')
          : button(page, 'Close Text editor'),
      ).toBeFocused();
    } else await press(info, button(page, 'Keep editing'));
    await expect(dialog).toHaveCount(0);
    await expect(content(page)).toHaveValue('draft');
  }

  // The Window menu only hides and raises windows, so it keeps the text.
  if (info.project.name === 'desktop') {
    await button(page, 'Window').click();
    await button(page, 'Show desktop').click();
    await button(page, 'Window').click();
    await page
      .locator('.menu-panel:popover-open')
      .getByRole('button', { name: 'Restore Text editor' })
      .click();
    await expect(content(page)).toHaveValue('draft');
    await expect(discard(page)).toHaveCount(0);
  }

  // Another file, or a new one, over a dirty one.
  await show(page, 'files');
  for (const next of [row(page, 'PortfolioOS.txt'), button(page, 'New file')]) {
    await press(info, next);
    await expect(discard(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(discard(page)).toHaveCount(0);
    await expect(next).toBeFocused();
  }
  await press(info, row(page, 'PortfolioOS.txt'));
  await press(info, button(page, 'Keep editing'));
  await expect(page.locator('#window-editor')).toBeVisible();
  await expect(content(page)).toHaveValue('draft');
  await show(page, 'files');
  await press(info, row(page, 'PortfolioOS.txt'));
  await press(info, button(page, 'Discard changes'));
  await expect(content(page)).toHaveValue(/engineering notes/);

  // Nothing is unsaved now, so closing does not ask.
  await press(info, await close());
  await expect(page.locator('#window-editor')).toHaveCount(0);
  await newFile(page, 'gone');
  await (await close()).press('Enter');
  await press(info, button(page, 'Discard changes'));
  await expect(page.locator('#window-editor')).toHaveCount(0);
  await show(page, 'editor');
  await expect(content(page)).toHaveValue('');
  expect(prompts).toBe(0);
});

test('phone Back keeps unsaved text and closes the dialog', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await newFile(page, 'draft');
  await page.goBack();
  await expect(page.locator('#launch-editor')).toBeFocused();
  await expect(discard(page)).toHaveCount(0);
  await page.locator('#launch-editor').click();
  await expect(content(page)).toHaveValue('draft');

  await (await closeControl(page, 'Text editor')).click();
  await expect(discard(page)).toBeVisible();
  await page.goBack();
  await expect(discard(page)).toHaveCount(0);
  await expect(page.locator('#launch-editor')).toBeVisible();
  await page.locator('#launch-editor').click();
  await expect(content(page)).toHaveValue('draft');
});

test('Reset this desktop names unsaved text and keeps it until confirmed', async ({
  page,
}) => {
  await newFile(page, 'kept', 'saved.txt');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saved.');
  await content(page).fill('not yet saved');
  await show(page, 'settings');
  const reset = button(page, 'Reset this desktop…');
  const dialog = page.getByRole('dialog', { name: 'Reset this desktop?' });
  for (const leave of ['Escape', 'Cancel']) {
    await reset.click();
    await expect(dialog.getByRole('listitem').first()).toHaveText(
      'Unsaved text in Text editor',
    );
    if (leave === 'Escape') await page.keyboard.press('Escape');
    else await button(page, 'Cancel').click();
    await expect(dialog).toBeHidden();
    await show(page, 'editor');
    await expect(content(page)).toHaveValue('not yet saved');
    await show(page, 'settings');
  }
  await reset.click();
  await button(page, 'Reset').click();
  await expect(page.getByText('Desktop reset.')).toBeVisible();
  await expect(page.locator('#window-editor')).toHaveCount(0);
  await show(page, 'editor');
  await expect(content(page)).toHaveValue('');
  await show(page, 'files');
  await button(page, 'My files').click();
  await expect(explorerStatus(page)).toHaveText(
    'No files here yet. Choose New file, then save it.',
  );
});

test('a reset during a save is refused and nothing is lost', async ({
  page,
}) => {
  await show(page, 'settings');
  await newFile(page, 'slow save', 'slow.txt');
  const release = await holdStorage(page);
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saving…');
  await expect(content(page)).not.toBeEditable();
  await show(page, 'settings');
  await button(page, 'Reset this desktop…').click();
  await button(page, 'Reset').click();
  await expect(page.locator('#window-settings')).toContainText(
    'A file operation is running. Try again when it finishes.',
  );
  await release();
  await show(page, 'editor');
  await expect(editorStatus(page)).toHaveText('Saved.');
  await expect(content(page)).toHaveValue('slow save');
  await show(page, 'files');
  await button(page, 'My files').click();
  await expect(row(page, 'slow.txt')).toBeVisible();
});

test('loading, empty folders and missing files each say so', async ({
  page,
}) => {
  const release = await holdStorage(page);
  await show(page, 'files');
  await expect(explorerStatus(page)).toHaveText('Loading files…');
  await release();
  await expect(explorerStatus(page)).toHaveText('');

  await button(page, 'My files').press('Enter');
  await expect(explorerStatus(page)).toHaveText(
    'No files here yet. Choose New file, then save it.',
  );
  await button(page, 'Up').press('Enter');
  await expect(page.locator('#window-files p[tabindex]')).toBeFocused();
  await button(page, 'Up').press('Enter');
  await row(page, 'tmp').press('Enter');
  await expect(page.locator('#window-files p[tabindex]')).toBeFocused();
  await expect(explorerStatus(page)).toHaveText('This folder is empty.');

  await seed(page, [
    ['/home/guest/Old', { kind: 'directory' }],
    ['/home/guest/gone.txt', { kind: 'file', text: 'soon gone' }],
  ]);
  await button(page, 'My files').click();
  await expect(row(page, 'gone.txt')).toBeVisible();
  await seed(page, []);
  await row(page, 'gone.txt').click();
  await expect(editorStatus(page)).toHaveText(
    'Couldn’t open this file. It may have been removed. Choose another in File explorer.',
  );
  await expect(content(page)).not.toBeEditable();
  await expect(button(page, 'Save')).toHaveCount(0);

  await show(page, 'files');
  await seed(page, [['/home/guest/Old', { kind: 'directory' }]]);
  await button(page, 'Project files').click();
  await button(page, 'My files').click();
  await expect(row(page, 'Old')).toHaveAccessibleName('Old Folder');
  await seed(page, []);
  await row(page, 'Old').click();
  await expect(explorerStatus(page)).toHaveText(
    'This folder no longer exists. Choose My files or Up.',
  );
});

test('an editor that is opening a file says so', async ({ page }) => {
  await show(page, 'files');
  await expect(row(page, 'PortfolioOS.txt')).toBeVisible();
  const release = await holdStorage(page);
  await row(page, 'PortfolioOS.txt').click();
  await expect(editorStatus(page)).toHaveText('Opening file…');
  await release();
  await expect(content(page)).toHaveValue(/engineering notes/);
});

test('saved names and text stay plain text', async ({ page }) => {
  const name = '<img src=x onerror=alert(1)>.txt';
  await seed(page, [
    ['/home/guest/' + name, { kind: 'file', text: '<em>Saved notes</em>' }],
  ]);
  await show(page, 'files');
  await button(page, 'My files').click();
  await row(page, name).click();
  await expect(content(page)).toHaveValue('<em>Saved notes</em>');
  await expect(page.locator('#window-editor code')).toHaveText(
    '/home/guest/' + name,
  );
  await expect(page.locator('.desk-content :is(img, em)')).toHaveCount(0);
});

test('blocked storage is named before and after saving', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('guest storage is blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  const warning =
    'Browser storage is unavailable or full. Changes last only until you reload or close this page.';
  await show(page, 'editor');
  await expect(page.locator('#window-editor')).toContainText(warning);
  await content(page).fill('for now');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saved for this session only.');
  await show(page, 'files');
  await expect(page.locator('#window-files')).toContainText(warning);
  await button(page, 'My files').click();
  await expect(row(page, 'Untitled.txt')).toBeVisible();
});

test('full storage says what happened and keeps the text', async ({ page }) => {
  const mebibyte = 'x'.repeat(1024 * 1024);
  await newFile(page, 'short', 'big.txt');
  await content(page).evaluate((element: HTMLTextAreaElement, text) => {
    // Typing a mebibyte would take minutes.
    const { set } = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!;
    set!.call(element, text);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, mebibyte + 'x');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText(
    'Not saved. A file can hold up to 1 MiB. Shorten the text and save again.',
  );
  expect((await content(page).inputValue()).length).toBe(mebibyte.length + 1);

  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const request = indexedDB.open('portfolio.guest-files', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('files');
        request.onsuccess = () => {
          const transaction = request.result.transaction('files', 'readwrite');
          transaction.oncomplete = () => {
            request.result.close();
            resolve();
          };
          transaction.objectStore('files').put(
            {
              version: 1,
              revision: 'full',
              nodes: Array.from({ length: 10 }, (_, index) => [
                '/home/guest/full' + index,
                {
                  kind: 'file',
                  revision: 'full' + index,
                  text: 'x'.repeat(1024 * 1024),
                },
              ]),
            },
            'guest',
          );
        };
      }),
  );
  await content(page).fill('one more');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText(
    'Not saved. Your saved files are full. Shorten the text, or copy it elsewhere and use Reset this desktop… in Settings.',
  );
  await expect(content(page)).toHaveValue('one more');
});

test('a browser that runs out of room keeps the file for the session', async ({
  page,
}) => {
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await newFile(page, 'no room');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saved for this session only.');
  await expect(page.locator('#window-editor')).toContainText(
    'Browser storage is unavailable or full.',
  );
});

test('a file app that fails to load offers a retry', async ({ page }) => {
  await page.route('**/assets/FileApps-*.js', (route) => route.abort());
  await page.locator('#launch-files').click();
  await expect(page.getByRole('alert')).toContainText(
    'File explorer couldn’t open.',
  );
  await expect(button(page, 'Try again')).toBeVisible();
});

test('the editor fills its window at every size', async ({ page }, info) => {
  await show(page, 'editor');
  const gaps = () =>
    content(page).evaluate((text) => {
      const pane = text.closest('.desk-content')!;
      const outer = pane.getBoundingClientRect();
      const inner = text.getBoundingClientRect();
      return {
        left: inner.left - outer.left,
        right: outer.left + pane.clientWidth - inner.right,
        // The status line sits under the text.
        bottom: outer.bottom - inner.bottom,
        pageOverflow: pane.scrollWidth - pane.clientWidth,
        scrolls: pane.scrollHeight - pane.clientHeight,
      };
    });
  const fills = async (size: string) => {
    await expect
      .poll(async () => {
        const { left, right, bottom, pageOverflow, scrolls } = await gaps();
        return (
          left <= 14 &&
          right <= 14 &&
          bottom <= 48 &&
          pageOverflow === 0 &&
          scrolls <= 0
        );
      }, size)
      .toBe(true);
  };
  for (const [width, height] of [
    [1440, 900],
    [2560, 1440],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [844, 390],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await fills(width + '×' + height);
    await expect(button(page, 'Save')).toBeInViewport({ ratio: 1 });
  }

  if (info.project.name === 'desktop') {
    await page.setViewportSize({ width: 1440, height: 900 });
    await button(page, 'Maximize Text editor').click();
    await fills('maximized');
    // The smallest floating window still holds the path, text and status.
    await page.evaluate(() =>
      localStorage.setItem(
        'portfolio.geometry.v1.editor',
        '{"x":0,"y":0,"width":1,"height":1}',
      ),
    );
    await page.reload();
    await show(page, 'editor');
    await button(page, 'Save').click();
    await expect(editorStatus(page)).toHaveText('Saved.');
    await fills('minimum');
    return;
  }
  // Playwright emulates touch but does not show the on-screen keyboard.
  await page.setViewportSize({ width: 390, height: 664 });
  await content(page).tap();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { value: 330 });
    viewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('.desk')).toHaveCSS('height', '330px');
  await fills('with a keyboard');
  await expect(content(page)).toBeFocused();
  await expect(button(page, 'Save')).toBeInViewport({ ratio: 1 });
});

test('file rows and controls are large enough and work by keyboard', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await show(page, 'files');
  await expect(
    page.getByRole('list', { name: 'Files in /portfolio/Projects' }),
  ).toBeVisible();
  await button(page, 'New file').focus();
  await page.keyboard.press('Tab');
  await expect(row(page, 'PortfolioOS.txt')).toBeFocused();
  for (const control of await page
    .locator('#window-files .desk-content button')
    .all()) {
    const box = (await control.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
  await page.keyboard.press('Enter');
  await expect(content(page)).toHaveValue(/engineering notes/);
  // Touch leaves the text alone, so no on-screen keyboard opens.
  if (info.project.name === 'touch')
    await expect(page.locator('#window-editor')).toBeFocused();
  else await expect(content(page)).toBeFocused();
});

/** Whether leaving the page would ask first. */
const asksToLeave = (page: Page) =>
  page.evaluate(() => {
    const leave = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leave);
    return leave.defaultPrevented;
  });

test('leaving asks while a file is saved for the session only', async ({
  page,
}) => {
  await newFile(page, 'kept');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saved.');
  expect(await asksToLeave(page)).toBe(false);

  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('guest storage is blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  // The refresh opened a blank editor.
  await content(page).fill('for now');
  await button(page, 'Save').click();
  await expect(editorStatus(page)).toHaveText('Saved for this session only.');
  expect(await asksToLeave(page)).toBe(true);

  // Closing the editor loses nothing, so only leaving the page asks.
  await (await closeControl(page, 'Text editor')).click();
  await expect(discard(page)).toHaveCount(0);
  await expect(page.locator('#window-editor')).toHaveCount(0);
  expect(await asksToLeave(page)).toBe(true);
  await show(page, 'files');
  await button(page, 'My files').click();
  await row(page, 'Untitled.txt').click();
  await expect(content(page)).toHaveValue('for now');

  await show(page, 'settings');
  await button(page, 'Reset this desktop…').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('.desk-frame')).toHaveCount(0);
  expect(await asksToLeave(page)).toBe(false);
});

test('Enter in the copy path saves the copy', async ({ page }) => {
  await seed(page, [
    ['/home/guest/Untitled.txt', { kind: 'file', text: 'first' }],
  ]);
  await newFile(page, 'second');
  await button(page, 'Save').click();
  const copyPath = page.getByRole('textbox', { name: 'Copy path' });
  await expect(copyPath).toBeFocused();
  await copyPath.press('Enter');
  await expect(editorStatus(page)).toHaveText('Saved.');
  await expect(
    page.locator('#window-editor').getByText('/home/guest/Copy of'),
  ).toBeVisible();
  await expect(content(page)).toHaveValue('second');
  await show(page, 'files');
  await button(page, 'My files').click();
  await expect(row(page, 'Copy of Untitled.txt')).toBeVisible();
  await row(page, 'Untitled.txt').click();
  await expect(content(page)).toHaveValue('first');
});

test('an editor that crashed no longer warns about its lost text', async ({
  page,
}) => {
  await seed(page, [
    ['/home/guest/Untitled.txt', { kind: 'file', text: 'first' }],
  ]);
  await newFile(page, 'second');
  // The editor moves focus here while React commits, so this breaks its window.
  await page.evaluate(() => {
    const focus = HTMLElement.prototype.focus;
    HTMLInputElement.prototype.focus = function (options) {
      if (this.labels?.[0]?.textContent?.startsWith('Copy path')) {
        HTMLInputElement.prototype.focus = focus;
        throw new Error('Broken editor');
      }
      focus.call(this, options);
    };
  });
  expect(await asksToLeave(page)).toBe(true);
  await button(page, 'Save').click();
  await expect(page.getByText('Text editor couldn’t open.')).toBeVisible();
  expect(await asksToLeave(page)).toBe(false);
  await button(page, 'Try again').click();
  await expect(content(page)).toHaveValue('');
  expect(await asksToLeave(page)).toBe(false);
  // New text is protected again.
  await content(page).fill('third');
  expect(await asksToLeave(page)).toBe(true);
  await content(page).fill('');
  await (await closeControl(page, 'Text editor')).click();
  await expect(discard(page)).toHaveCount(0);
  await expect(page.locator('#window-editor')).toHaveCount(0);
});
