import { expect, type Page } from '@playwright/test';

/** Fill the six one-digit boxes (email code or authenticator code). */
export async function fillSixDigits(page: Page, code = '123456') {
  const boxes = page.locator('input[inputmode="numeric"]');
  await expect(boxes).toHaveCount(6);
  for (let i = 0; i < 6; i++) await boxes.nth(i).fill(code[i]);
}

/** Enter an email address and request the sign-in code. */
export async function requestCode(page: Page, email: string) {
  await page.locator('input[type="email"]').fill(email);
  await page.getByRole('button', { name: 'Send 6-Digit Code' }).click();
  await expect(page.getByText('Enter Verification Code')).toBeVisible();
}
