import { test, expect } from '@playwright/test';

test.describe('public site', () => {
  test('home page loads with search and no error banner', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('input[placeholder*="Search cars, phones"]:visible').first()).toBeVisible();
    await expect(page.getByText(/ERROR \(/i)).toHaveCount(0);
  });

  test('browse page shows ads', async ({ page }) => {
    await page.goto('/browse');
    await expect(page.getByTestId('listing-card').first()).toBeVisible();
  });

  test('an ad opens on its own address', async ({ page }) => {
    await page.goto('/browse');
    const first = page.getByTestId('listing-card').first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page).toHaveURL(/\/listing\//);
    await expect(page.getByText(/ETB|Birr/i).first()).toBeVisible();
  });

  test('an unknown address does not crash', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.locator('body')).not.toContainText('Unexpected Application Error');
  });
});
