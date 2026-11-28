import { expect, type Page } from '@playwright/test';

/** Fill the six one-digit boxes (SMS code or authenticator code). */
export async function fillSixDigits(page: Page, code = '123456') {
  const boxes = page.locator('input[inputmode="numeric"]');
  await expect(boxes).toHaveCount(6);
  for (let i = 0; i < 6; i++) await boxes.nth(i).fill(code[i]);
}

/** Enter a phone number and request the SMS code. */
export async function requestCode(page: Page, phone: string) {
  await page.locator('input[type="tel"]').fill(phone);
  await page.getByRole('button', { name: 'Send 6-Digit Code' }).click();
  await expect(page.getByText('Enter Verification Code')).toBeVisible();
}
