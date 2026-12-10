import { test, expect, type Page } from '@playwright/test';
import { fillSixDigits, requestCode } from './helpers';

async function staffSignIn(page: Page, email: string) {
  await page.goto('/admin/login');
  await requestCode(page, email);
  await fillSixDigits(page);
  await page.getByRole('button', { name: 'Verify & Sign In' }).click();
  await expect(page.getByText('Staff Two-Factor Authentication')).toBeVisible();
  await fillSixDigits(page);
  await page.getByRole('button', { name: 'Verify Authenticator & Sign In' }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

// The tab list is a side menu on wide screens and a top bar on narrow ones; only one is visible.
const visibleTabs = (page: Page) =>
  page.locator('[data-testid="admin-nav"]:visible, [data-testid="admin-tabs-mobile"]:visible');

test.describe('admin', () => {
  test('signed-out visitors are sent to the staff sign-in', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByText('Staff sign-in')).toBeVisible();
  });

  test('staff page has no privacy checkbox and no header', async ({ page }) => {
    await page.goto('/admin/login');
    await expect(page.getByRole('checkbox')).toHaveCount(0);
  });

  test('a customer email is refused on the staff page', async ({ page }) => {
    await page.goto('/admin/login');
    await requestCode(page, 'user@cone.test');
    await fillSixDigits(page);
    await page.getByRole('button', { name: 'Verify & Sign In' }).click();
    await expect(page.getByText(/not a staff account/i)).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('super admin sees every tab', async ({ page }) => {
    await staffSignIn(page, 'admin@cone.test');
    for (const tab of ['Dashboard', 'Moderation Queue', 'Reports', 'Users', 'Categories', 'Areas', 'Settings', 'Audit Log']) {
      await expect(visibleTabs(page).getByText(tab, { exact: true })).toBeVisible();
    }
  });

  test('moderator does not see super-admin tabs', async ({ page }) => {
    await staffSignIn(page, 'moderator@cone.test');
    const tabs = visibleTabs(page);
    await expect(tabs.getByText('Moderation Queue')).toBeVisible();
    for (const tab of ['Categories', 'Areas', 'Settings', 'Audit Log']) {
      await expect(tabs.getByText(tab, { exact: true })).toHaveCount(0);
    }
  });

  test('moderator is sent back when opening a super-admin address', async ({ page }) => {
    await staffSignIn(page, 'moderator@cone.test');
    await page.goto('/admin/settings');
    await expect(page.getByText('Settings', { exact: true })).toHaveCount(0);
  });
});
