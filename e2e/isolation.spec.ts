import { expect, test } from '@playwright/test';
import { editorText, openTicket, replaceCss } from './helpers';

test('changing one exercise cannot modify another exercise’s code or preview', async ({ page }) => {
  await openTicket(page, 'grid-blowout');
  const gridStarter = await editorText(page);

  await page.getByTestId('ticket-clipped-popover').click();
  const popoverStarter = await editorText(page);
  await replaceCss(page, '.card { outline: 4px solid lime; }');
  await page.getByTestId('reveal-hint').click();

  // The other exercise is untouched: code, hints, preview and status.
  await page.getByTestId('ticket-grid-blowout').click();
  await expect(page.getByTestId('workbench')).toHaveAttribute('data-exercise', 'grid-blowout');
  expect(await editorText(page)).toBe(gridStarter);
  await expect(page.getByTestId('hint')).toHaveCount(0);
  await expect(page.getByTestId('ticket-grid-blowout')).toHaveAttribute('data-status', 'new');
  const gridPreview = page.frameLocator('[data-testid="preview-mine"]');
  await expect(gridPreview.locator('.tile').first()).toBeVisible();
  const outline = await gridPreview.locator('body').evaluate(() => document.querySelector('.card') === null);
  expect(outline).toBe(true);

  // And the edited exercise kept its own draft.
  await page.getByTestId('ticket-clipped-popover').click();
  expect(await editorText(page)).toBe('.card { outline: 4px solid lime; }');
  expect(await editorText(page)).not.toBe(popoverStarter);
  await expect(page.getByTestId('hint')).toHaveCount(1);
});

test('previews are sandboxed and cannot reach the app', async ({ page }) => {
  await openTicket(page, 'clipped-popover');
  const frame = page.getByTestId('preview-mine');
  await expect(frame).toHaveAttribute('sandbox', '');
  // Markup injected through CSS stays inside the <style> element.
  await replaceCss(page, '</style><h1 id="pwned">injected</h1><style>');
  const preview = page.frameLocator('[data-testid="preview-mine"]');
  await expect(preview.locator('.card')).toBeVisible();
  await expect(preview.locator('#pwned')).toHaveCount(0);
});

test('a malformed edit keeps the editor usable and reset restores the starter', async ({ page }) => {
  await openTicket(page, 'clipped-popover');
  const starter = await editorText(page);
  await replaceCss(page, '.card { overflow: hidden\n.popover { color red; }\n/* never closed');
  await expect(page.getByTestId('lint-warning')).toBeVisible();
  await expect(page.locator('.cm-lint-marker-error').first()).toBeVisible();

  // Still typing works, and the check still runs and reports.
  await page.keyboard.insertText(' */');
  await page.getByTestId('check').click();
  await expect(page.getByTestId('check-result')).toBeVisible();

  await page.getByTestId('reset').click();
  expect(await editorText(page)).toBe(starter);
  await expect(page.getByTestId('lint-warning')).toHaveCount(0);
});
