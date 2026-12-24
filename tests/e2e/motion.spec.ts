import { expect, test, type Page } from '@playwright/test';

// The taskbar entry of the active app minimizes it too, under the same name.
const minimizeButton = (page: Page, name: string) =>
  page.locator('.desk-title').getByRole('button', { name: 'Minimize ' + name });

test.use({
  viewport: { width: 1280, height: 860 },
  reducedMotion: 'no-preference',
});

async function desktop(page: Page) {
  await page.addInitScript(() =>
    sessionStorage.setItem('portfolio.boot.v1', 'done'),
  );
  await page.goto('/desktop.html');
}

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

async function pauseFrames(page: Page) {
  // Pause native window playback to inspect transitions without racing a short duration.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options);
      if (this.classList.contains('desk-frame')) animation.pause();
      return animation;
    };
  });
}

test('window motion is interruptible and never delays focus, input, or a restored session', async ({
  page,
}, info) => {
  const touch = info.project.name === 'touch';
  await pauseFrames(page);
  await desktop(page);
  await button(page, 'Terminal').press('Enter');
  const frame = page.locator('#window-terminal');
  const content = frame.getByRole('textbox', { name: 'Terminal command' });
  // Focus returns to the prompt, or to the window where typing needs a tap.
  const focused = touch ? frame : content;
  await expect(focused).toBeFocused();
  await expect(frame).toHaveAttribute('data-phase', 'opening');
  const finish = () =>
    frame.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  await finish();
  await content.fill('Retain this input');
  const controls = frame.locator('.desk-title button:last-child');
  const close = await controls.boundingBox();
  await button(page, 'Maximize Terminal').press('Enter');
  expect((await controls.boundingBox())!.width).toBe(close!.width);
  await expect(frame).toHaveAttribute('data-phase', 'maximizing');
  await frame.evaluate((el) => {
    el.getAnimations()[0].currentTime = 90;
  });
  const before = await frame.boundingBox();
  await button(page, 'Restore Terminal size').press('Enter');
  await expect(frame).toHaveAttribute('data-phase', 'unmaximizing');
  const after = await frame.boundingBox();
  expect(Math.abs(before!.width - after!.width)).toBeLessThan(1);
  await finish();
  await minimizeButton(page, 'Terminal').press('Enter');
  await expect(frame).toHaveAttribute('data-phase', 'minimizing');
  await expect(frame).toHaveAttribute('inert', '');
  await expect(button(page, 'Terminal')).toBeFocused();
  await button(page, 'Restore Terminal').press('Enter');
  await expect(frame).toHaveAttribute('data-phase', 'restoring');
  await expect(focused).toBeFocused();
  await expect(content).toHaveValue('Retain this input');
  await expect
    .poll(() => frame.evaluate((el) => el.getAnimations().length))
    .toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  expect(await frame.evaluate((el) => el.getAnimations().length)).toBe(0);
  await minimizeButton(page, 'Terminal').click();
  await expect(frame).toBeHidden();
});

test('moving tracks the pointer, settles at release and saves only the final position', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2026, 5, 1, 10));
  await desktop(page);
  await button(page, 'Settings').click();
  const frame = page.locator('#window-settings');
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  const start = (await frame.boundingBox())!;
  const handle = (await button(page, 'Move Settings').boundingBox())!;
  await page.mouse.move(handle.x + 30, handle.y + 20);
  await page.mouse.down();
  await expect(button(page, 'Move Settings')).toHaveCSS(
    'color',
    'rgb(25, 38, 51)',
  );
  await page.mouse.move(handle.x + 150, handle.y + 70, { steps: 6 });
  await expect(frame).toHaveAttribute('data-phase', 'moving');
  const moved = await frame.boundingBox();
  expect(moved!.x).toBe(start.x + 120);
  expect(moved!.y).toBe(start.y + 50);
  const stored = () =>
    page.evaluate(() => localStorage.getItem('portfolio.geometry.v1.settings'));
  expect(await stored()).toBeNull();
  await page.mouse.up();
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  expect(await frame.boundingBox()).toEqual(moved);
  expect(JSON.parse((await stored())!).x).toBe(start.x + 120);
  await page.reload();
  await expect.poll(() => frame.boundingBox()).toEqual(moved);
});

test('a delayed app announces loading and reveals its content without stealing focus', async ({
  page,
}) => {
  await desktop(page);
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route('**/assets/Terminal-*.js', async (route) => {
    await gate;
    await route.continue();
  });
  await button(page, 'Terminal').click();
  const frame = page.locator('#window-terminal');
  const pending = frame.getByRole('status');
  try {
    await expect(pending).toHaveText('Opening Terminal…');
    await expect
      .poll(() =>
        pending.evaluate((el) => el.getAnimations({ subtree: true }).length),
      )
      .toBeGreaterThan(0);
    await button(page, 'Move Terminal').focus();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(() =>
        pending.evaluate((el) => el.getAnimations({ subtree: true }).length),
      )
      .toBe(0);
  } finally {
    resume();
  }
  await expect(
    page.getByRole('textbox', { name: 'Terminal command' }),
  ).toBeVisible();
  await expect(button(page, 'Move Terminal')).toBeFocused();
});

test('the local Reduce motion preference also bypasses lifecycle animations', async ({
  page,
}) => {
  await desktop(page);
  await button(page, 'Settings').click();
  const choice = page.getByLabel('Motion');
  await choice.selectOption('reduce');
  await button(page, 'Maximize Settings').click();
  const frame = page.locator('#window-settings');
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  expect(
    await frame.evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  // Restoring returns to the control last used, so use the choice first.
  await choice.focus();
  await minimizeButton(page, 'Settings').click();
  await expect(frame).toBeHidden();
  await button(page, 'Restore Settings').click();
  await expect(choice).toBeFocused();
  expect(await frame.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('compact open and restore survive the taskbar resize and Home keeps the session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await pauseFrames(page);
  await desktop(page);
  const frame = page.locator('#window-settings');
  const finish = () =>
    frame.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  for (const phase of ['opening', 'restoring']) {
    await button(page, 'Settings').press('Enter');
    await expect(frame).toBeFocused();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
        ),
    );
    await expect(frame).toHaveAttribute('data-phase', phase);
    await finish();
    await expect(frame).toHaveAttribute('data-phase', 'idle');
    expect((await frame.boundingBox())!.width).toBe(390);
    await button(page, 'Home').press('Enter');
    await expect(frame).toHaveAttribute('inert', '');
    await finish();
    await expect(frame).toBeHidden();
    await expect(button(page, 'Settings')).toBeFocused();
  }
});

test('minimizing a tile preserves its taskbar target and resting geometry', async ({
  page,
}) => {
  await desktop(page);
  await button(page, 'Settings').click();
  const frame = page.locator('#window-settings');
  await page.getByLabel('Window layout').selectOption('tiled');
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  const tile = await frame.boundingBox();
  const icon = page.locator('#switch-settings svg');
  const target = await icon.boundingBox();
  await minimizeButton(page, 'Settings').click();
  await expect(frame).toHaveAttribute('data-phase', 'minimized');
  await expect(frame).toBeHidden();
  expect((await icon.boundingBox())!.x).toBe(target!.x);
  await button(page, 'Restore Settings').click();
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  expect(await frame.boundingBox()).toEqual(tile);
  expect(await frame.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('a snap starts from where the pointer let go, and a lift does not animate', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'touch', 'Drives a mouse pointer.');
  await pauseFrames(page);
  await desktop(page);
  await button(page, 'Settings').click();
  const frame = page.locator('#window-settings');
  const finish = () =>
    frame.evaluate((el) => el.getAnimations().forEach((a) => a.finish()));
  await finish();
  const title = button(page, 'Move Settings');
  const grab = async () => {
    const at = (await title.boundingBox())!;
    await page.mouse.move(at.x + 60, at.y + 20);
    await page.mouse.down();
  };
  await grab();
  await page.mouse.move(4, 400, { steps: 4 });
  const held = (await frame.boundingBox())!;
  await page.mouse.up();
  await expect(frame).toHaveAttribute('data-phase', 'snapping');
  const released = (await frame.boundingBox())!;
  for (const side of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(released[side] - held[side])).toBeLessThan(2);
  await finish();
  await expect(frame).toHaveAttribute('data-phase', 'idle');
  expect((await frame.boundingBox())!.width).toBe(640);

  await grab();
  await page.mouse.move(500, 300, { steps: 4 });
  await expect(frame).toHaveAttribute('data-phase', 'moving');
  // The raised shadow is a CSS transition. The layout itself must not animate.
  expect(
    await frame.evaluate(
      (el) =>
        el.getAnimations().filter((a) => !(a instanceof CSSTransition)).length,
    ),
  ).toBe(0);
  expect((await frame.boundingBox())!.width).toBe(420);
  await page.mouse.up();
  await expect(frame).toHaveAttribute('data-phase', 'idle');
});

test('a device with reduced motion says why the desktop is still and lets the visitor animate it', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('portfolio.wallpaper.view.v1', '"2d"'),
  );
  await desktop(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const wallpaper = page.locator('.desk-wallpaper');
  const picture = () =>
    wallpaper.evaluate((el) => (el as HTMLCanvasElement).toDataURL());
  await expect(page.locator('.desk')).toHaveAttribute('data-motion', 'reduced');
  const still = await picture();
  await page.waitForTimeout(400);
  expect(await picture()).toBe(still);

  await button(page, 'Motion is off').click();
  await expect(
    page.getByText('This device asks for reduced motion.'),
  ).toBeVisible();
  const choice = page.getByLabel('Motion');
  await expect(choice).toHaveValue('system');
  await choice.selectOption('animate');
  // The choice lasts, and the note no longer has anything to explain.
  await page.reload();
  await expect(button(page, 'Motion is off')).toHaveCount(0);
  const before = await picture();
  await expect.poll(picture).not.toBe(before);

  // Settings is still open after the reload, so Terminal opens from the bar.
  await button(page, 'Open Terminal').click();
  const terminal = page.locator('#window-terminal');
  await expect(
    terminal.getByRole('button', { name: 'Pause' }).first(),
  ).toBeVisible();
  const globe = await terminal.innerText();
  await expect.poll(() => terminal.innerText()).not.toBe(globe);

  // The office follows the same choice until the visitor makes another there.
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/reduce-motion/);
});
