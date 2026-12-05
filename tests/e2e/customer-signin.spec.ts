import { test, expect } from '@playwright/test';
import { fillSixDigits, requestCode } from './helpers';

test.describe('customer sign-in', () => {
  test('shows no staff numbers or staff wording', async ({ page }) => {
    await page.goto('/signin');
    await expect(page.getByText('Sign in to Cone')).toBeVisible();
    const body = page.locator('body');
    await expect(body).not.toContainText('9999');
    await expect(body).not.toContainText('8888');
    await expect(body).not.toContainText(/super admin/i);
    await expect(body).not.toContainText(/moderator/i);
    await expect(body).not.toContainText(/staff/i);
  });

  test('a normal customer can sign in', async ({ page }) => {
    await page.goto('/signin');
    await requestCode(page, '0911234567');
    await fillSixDigits(page);
    await page.getByRole('button', { name: 'Verify & Sign In' }).click();
    await expect(page).not.toHaveURL(/\/signin/);
  });

  test('a new customer must give a name and area before continuing', async ({ page }) => {
    await page.goto('/signin');
    await requestCode(page, '0911234567');
    await fillSixDigits(page);
    await page.getByRole('button', { name: 'Verify & Sign In' }).click();
    await expect(page.getByTestId('welcome-heading')).toBeVisible();

    // Nothing filled in: blocked, with messages
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(/choose your area/i)).toBeVisible();
    await expect(page.getByTestId('welcome-heading')).toBeVisible();

    // Visiting another page sends them back
    await page.goto('/post');
    await expect(page.getByTestId('welcome-heading')).toBeVisible();

    await page.getByPlaceholder('e.g. Abebe Kebede').fill('Abebe Kebede');
    await page.locator('select').selectOption({ value: 'Bole' });
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByTestId('welcome-heading')).toHaveCount(0);
  });

  test('a staff number is refused here and sent to the staff page', async ({ page }) => {
    await page.goto('/signin');
    await requestCode(page, '0911239999');
    await fillSixDigits(page);
    await page.getByRole('button', { name: 'Verify & Sign In' }).click();
    await expect(page.getByText(/staff sign-in page/i)).toBeVisible();
    await expect(page.getByText('Staff Two-Factor Authentication')).toHaveCount(0);
    await expect(page).toHaveURL(/\/signin/);
  });

  test('a wrong-length phone number is rejected', async ({ page }) => {
    await page.goto('/signin');
    await page.locator('input[type="tel"]').fill('12345');
    await page.getByRole('button', { name: 'Send 6-Digit Code' }).click();
    await expect(page.getByText('Enter Verification Code')).toHaveCount(0);
  });
});
