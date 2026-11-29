import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary).toEqual([]);
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe (${scheme})`, () => {
    // Reduced motion so axe never samples a card mid fade-in (false contrast failures).
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' });

    for (const path of ['/', '/products/camera', '/login', '/signup', '/does-not-exist']) {
      test(`no WCAG violations on ${path}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('h1')).toBeVisible();
        await page.waitForLoadState('networkidle');
        await expectNoViolations(page);
      });
    }

    test('no WCAG violations in the open cart and on a failed form', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: /^Add Camera to cart/ }).click();
      await page.getByRole('button', { name: /^Cart 1 item/ }).click();
      await expect(page.getByRole('dialog', { name: /Your cart/ })).toBeVisible();
      await expectNoViolations(page);
      await page.keyboard.press('Escape');

      await page.goto('/login');
      await page.getByRole('button', { name: 'Log in' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await expectNoViolations(page);
    });
  });
}
