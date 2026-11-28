import { test, expect } from '@playwright/test';

test.describe('public site', () => {
  test('home page loads with search and no error banner', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByPlaceholder(/Search cars, phones/i).first()).toBeVisible();
    await expect(page.getByText(/ERROR \(/i)).toHaveCount(0);
  });

  test('browse page shows ads', async ({ page }) => {
    await page.goto('/browse');
    await expect(page.locator('a[href^="/listing/"], [data-listing-card]').first()).toBeVisible();
  });

  test('an ad opens on its own address', async ({ page }) => {
    await page.goto('/browse');
    const first = page.locator('a[href^="/listing/"]').first();
    await expect(first).toBeVisible();
    const href = await first.getAttribute('href');
    await page.goto(href!);
    await expect(page).toHaveURL(/\/listing\//);
    await expect(page.getByText(/ETB|Birr/i).first()).toBeVisible();
  });

  test('an unknown address does not crash', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('body')).not.toContainText('Unexpected Application Error');
  });
});
