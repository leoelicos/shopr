import { expect, test } from '@playwright/test';

test('skip link moves focus to the main content', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard flow');
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});

test('filters live in the URL and the result count is announced', async ({ page }) => {
  await page.goto('/');
  const toys = page.getByRole('radio', { name: 'Toys' });
  // The radio is visually replaced by its chip label, so click (not check) and assert.
  await toys.click({ force: true });
  await expect(toys).toBeChecked();
  await expect(page).toHaveURL(/category=toys/);
  await expect(page.getByRole('heading', { level: 2, name: 'Toys' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /products? shown/ })).toBeAttached();

  await page.getByLabel('Search').fill('zzz');
  await expect(page.getByText('Nothing matches those filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('list', { name: 'Products' }).getByRole('listitem')).toHaveCount(12);
});

test('cart dialog traps focus, closes on Escape and returns focus', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard flow');
  await page.goto('/');
  await page.getByRole('button', { name: /^Add Teddy Bear to cart/ }).click();
  const cartButton = page.getByRole('button', { name: /^Cart \d+ items?$/ });
  await cartButton.click();
  const dialog = page.getByRole('dialog', { name: /Your cart/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Increase quantity of Teddy Bear' }).click();
  await expect(dialog.getByRole('group', { name: 'Quantity for Teddy Bear' })).toContainText('2');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(cartButton).toBeFocused();
  await expect(page.getByRole('button', { name: /^Cart 2 items/ })).toBeVisible();
});

test('product page moves focus to its heading', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Camera', exact: true }).click();
  await expect(page).toHaveURL(/\/products\/camera$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Camera' })).toBeFocused();
});

test('login form shows a focused error summary', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByRole('button', { name: 'Log in' }).click();
  const summary = page.getByRole('alert');
  await expect(summary).toBeFocused();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await summary.getByRole('link', { name: /valid email/ }).click();
  await expect(page.getByLabel('Email')).toBeFocused();
});

test('sign up, buy two things (demo checkout) and see the order', async ({ page }) => {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await page.goto('/');
  await page.getByRole('button', { name: /^Add Canned Coffee to cart/ }).click();
  await page.getByRole('button', { name: /^Add Spinning Top to cart/ }).click();
  await page.getByRole('button', { name: /^Cart 2 items/ }).click();
  await page.getByRole('link', { name: /^Checkout/ }).click();

  // Guests are sent to log in, then onward to sign up, and come back to checkout.
  await expect(page).toHaveURL(/\/login\?next=%2Fcheckout/);
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('First name').fill('Ada');
  await page.getByLabel('Last name').fill('Lovelace');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('correct horse battery');
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible();
  await page.getByRole('button', { name: /^Pay \$/ }).click();

  await expect(page).toHaveURL(/\/success\?session_id=demo_/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you! Your order is in.');
  await expect(page.getByRole('button', { name: /^Cart 0 items/ })).toBeVisible();

  await page.getByRole('link', { name: 'See all orders' }).click();
  const orders = page.getByRole('list', { name: /Your orders/ });
  await expect(orders.getByRole('listitem').first()).toContainText('2 items');
});
