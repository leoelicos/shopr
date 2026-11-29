import { expect, test } from '@playwright/test';

test.describe('service worker', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only');

  test('serves the shell offline and never caches API responses', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    // Reload so the page is controlled and the shell + assets are cached.
    await page.reload();
    await expect(page.getByRole('list', { name: 'Products' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);

    const cachedUrls = () =>
      page.evaluate(async () => {
        const urls: string[] = [];
        for (const name of await caches.keys()) {
          for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
        }
        return urls;
      });
    // Route chunks are prefetched on idle, so pages you haven't opened yet still work offline.
    await expect
      .poll(async () => (await cachedUrls()).some((u) => /\/assets\/Product-.*\.js$/.test(u)))
      .toBe(true);

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const req of await (await caches.open(name)).keys()) urls.push(new URL(req.url).pathname);
      }
      return urls;
    });
    expect(cached).toContain('/index.html');
    expect(cached.some((u) => u.startsWith('/assets/'))).toBe(true);
    expect(cached.filter((u) => u.startsWith('/graphql') || u.startsWith('/api/'))).toEqual([]);

    await context.setOffline(true);
    await page.goto('/products/camera');
    await expect(page.getByText('You’re offline.', { exact: false })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('Can’t reach the shop');
    await context.setOffline(false);
  });
});
