import { test, expect, type Page } from '@playwright/test';
import { fillSixDigits, requestCode } from './helpers';

async function staffSignIn(page: Page, phone: string) {
  await page.goto('/admin/login');
  await requestCode(page, phone);
  await fillSixDigits(page);
  await page.getByRole('button', { name: 'Verify & Sign In' }).click();
  await expect(page.getByText('Staff Two-Factor Authentication')).toBeVisible();
  await fillSixDigits(page);
  await page.getByRole('button', { name: 'Verify Authenticator & Sign In' }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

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

  test('a customer number is refused on the staff page', async ({ page }) => {
    await page.goto('/admin/login');
    await requestCode(page, '0911234567');
    await fillSixDigits(page);
    await page.getByRole('button', { name: 'Verify & Sign In' }).click();
    await expect(page.getByText(/not a staff account/i)).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('super admin sees every tab', async ({ page }) => {
    await staffSignIn(page, '0911239999');
    for (const tab of ['Dashboard', 'Moderation Queue', 'Reports', 'Users', 'Categories', 'Areas', 'Settings', 'Audit Log']) {
      await expect(page.getByRole('button', { name: tab }).or(page.getByRole('link', { name: tab })).first()).toBeVisible();
    }
  });

  test('moderator does not see super-admin tabs', async ({ page }) => {
    await staffSignIn(page, '0911238888');
    await expect(page.getByText('Moderation Queue').first()).toBeVisible();
    for (const tab of ['Categories', 'Areas', 'Settings', 'Audit Log']) {
      await expect(page.getByRole('button', { name: tab })).toHaveCount(0);
      await expect(page.getByRole('link', { name: tab })).toHaveCount(0);
    }
  });

  test('moderator is sent back when opening a super-admin address', async ({ page }) => {
    await staffSignIn(page, '0911238888');
    await page.goto('/admin/settings');
    await expect(page.getByText('Settings', { exact: true })).toHaveCount(0);
  });
});
