import { expect, test } from '@playwright/test';

const origin = 'https://essarebano.github.io';
const image = origin + '/preview.jpg';
const titles = {
  '/': 'The Office',
  '/desktop.html': 'Desktop',
  '/race.html': 'Skyway HEX',
  '/terminal.html': 'Terminal',
  '/about/': 'Profile',
  '/experience/': 'Experience',
  '/projects/': 'Projects',
  '/projects/portfolio-os/': 'Portfolio OS',
  '/resume/': 'CV',
  '/missing/page/': 'Page not found',
};
const placeholders = ['/experience/', '/resume/'];
const publicRoutes = Object.keys(titles).filter((r) => r !== '/missing/page/');

// Width and height from the first JPEG frame header.
function jpegSize(data: Buffer) {
  for (let at = 2; at < data.length; at += 2 + data.readUInt16BE(at + 2))
    if (data[at + 1] >= 0xc0 && data[at + 1] <= 0xc2)
      return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)];
}

test.describe('as a link unfurler reads it', () => {
  test.use({ javaScriptEnabled: false });

  test('every route names its title, preview image and icons', async ({
    page,
  }) => {
    expect(new Set(Object.values(titles)).size).toBe(publicRoutes.length + 1);
    for (const [route, title] of Object.entries(titles)) {
      await page.goto(route);
      await expect(page).toHaveTitle(title + ' · Essa Rebano');
      for (const [selector, href] of [
        ['link[rel=icon][type="image/svg+xml"]', '/favicon.svg'],
        ['link[rel=apple-touch-icon]', '/apple-touch-icon.png'],
      ])
        await expect(page.locator(selector)).toHaveAttribute('href', href);
      if (!publicRoutes.includes(route)) continue;
      for (const [name, value] of [
        ['og:image', image],
        ['og:image:type', 'image/jpeg'],
        ['og:image:width', '1200'],
        ['og:image:height', '630'],
        ['og:image:alt', /office/],
      ] as const)
        await expect(page.locator(`meta[property="${name}"]`)).toHaveAttribute(
          'content',
          value,
        );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );
      await expect(
        page.locator('meta[name=robots][content=noindex]'),
      ).toHaveCount(placeholders.includes(route) ? 1 : 0);
      const data = page.locator('script[type="application/ld+json"]');
      if (route !== '/' && route !== '/about/') {
        await expect(data).toHaveCount(0);
        continue;
      }
      expect(JSON.parse((await data.textContent())!)).toEqual({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Essa Rebano',
        jobTitle: 'Software Engineer',
        url: origin + '/',
        sameAs: [
          'https://github.com/essarebano',
          'https://www.linkedin.com/in/essarebano/',
        ],
      });
    }
  });
});

test('ships the images, sitemap and robots file', async ({ request }) => {
  const file = async (path: string, type: RegExp) => {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toMatch(type);
    return response.body();
  };
  const preview = await file('/preview.jpg', /jpeg/);
  expect(jpegSize(preview)).toEqual([1200, 630]);
  expect(preview.length).toBeLessThan(300 * 1024);
  const touch = await file('/apple-touch-icon.png', /png/);
  expect([touch.readUInt32BE(16), touch.readUInt32BE(20)]).toEqual([180, 180]);
  // Colour type 2 is RGB, so iOS gets no transparency.
  expect(touch[25]).toBe(2);
  await file('/favicon.svg', /svg/);
  await file('/favicon.ico', /icon/);

  expect((await file('/robots.txt', /text/)).toString()).toBe(
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  );
  const sitemap = (await file('/sitemap.xml', /xml/)).toString();
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, u]) => u);
  expect(urls).toEqual(
    publicRoutes
      .filter((route) => !placeholders.includes(route))
      .map((route) => origin + route),
  );
  for (const url of urls)
    expect((await request.get(new URL(url).pathname)).status(), url).toBe(200);
});

test('a visit leaves the preview alone and the data breaks no policy', async ({
  page,
}) => {
  const requests: string[] = [];
  const problems: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (event) =>
      console.error('CSP ' + event.violatedDirective),
    ),
  );
  for (const route of ['/', '/about/']) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
  }
  expect(requests.filter((url) => url.includes('preview.'))).toEqual([]);
  expect(problems).toEqual([]);
});

test('the error page allows its own icons without allowing scripts', async ({
  page,
}) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text()))
      violations.push(message.text());
  });
  await page.goto('/404.html');
  const policy = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(policy).toHaveAttribute('content', /default-src 'none';/);
  await expect(policy).toHaveAttribute('content', /img-src 'self';/);
  expect(violations).toEqual([]);
});
