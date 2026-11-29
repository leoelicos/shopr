/**
 * Regenerate README screenshots from the running app.
 *   npm run build && npm start   (in another terminal, no .env needed)
 *   npm run screenshots
 */
import { mkdir } from 'node:fs/promises';
import { chromium, type Page } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:3001';
const OUT = 'docs/screenshots';

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  // Load every lazy image before capturing.
  await page.evaluate(async () => {
    for (const img of document.querySelectorAll('img')) img.loading = 'eager';
    await Promise.all([...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null))));
  });
  await page.waitForTimeout(200);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

const desktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  colorScheme: 'light',
  reducedMotion: 'reduce',
});
const page = await desktop.newPage();

await page.goto(`${BASE}/`);
await settle(page);
await page.screenshot({ path: `${OUT}/home.png` });

await page.goto(`${BASE}/?category=toys`);
await settle(page);
await page.locator('#catalog').screenshot({ path: `${OUT}/catalog-filtered.png` });

await page.goto(`${BASE}/products/camera`);
await settle(page);
await page.screenshot({ path: `${OUT}/product.png` });

await page.getByRole('button', { name: /^Add to cart/ }).click();
await page.goto(`${BASE}/products/canned-coffee`);
await settle(page);
await page.getByRole('button', { name: /^Add to cart/ }).click();
await page.getByRole('button', { name: /^Cart \d+ items?$/ }).click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/cart.png` });
await page.keyboard.press('Escape');

await page.goto(`${BASE}/signup`);
await page.getByRole('button', { name: 'Create account' }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${OUT}/signup-errors.png` });

await page.goto(`${BASE}/login?next=%2Fcheckout`);
await page.getByLabel('Email').fill('pamela@testmail.com');
await page.getByLabel('Password').fill('password12345');
await page.getByRole('button', { name: 'Log in' }).click();
await page.waitForURL(/\/checkout$/);
await settle(page);
await page.screenshot({ path: `${OUT}/checkout.png` });

await page.getByRole('button', { name: /^Pay \$/ }).click();
await page.waitForURL(/\/success/);
await settle(page);
await page.screenshot({ path: `${OUT}/success.png` });

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  colorScheme: 'dark',
  reducedMotion: 'reduce',
});
const phone = await mobile.newPage();
await phone.goto(`${BASE}/`);
await settle(phone);
await phone.screenshot({ path: `${OUT}/mobile-dark-home.png` });
await phone.goto(`${BASE}/products/teddy-bear`);
await settle(phone);
await phone.screenshot({ path: `${OUT}/mobile-dark-product.png` });

await browser.close();
console.info(`Saved screenshots to ${OUT}/`);
