import { expect, test } from '@playwright/test';
import { openTicket } from './helpers';

test('the café works on a phone without sideways scrolling', async ({ page }) => {
  await openTicket(page, 'grid-blowout');
  await expect(page.getByTestId('cafe-app')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.getByTestId('vp-1024').click();
  await expect(page.getByTestId('preview-mine')).toHaveCSS('width', '1024px');
  const stillNoOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(stillNoOverflow).toBeLessThanOrEqual(1);
});
