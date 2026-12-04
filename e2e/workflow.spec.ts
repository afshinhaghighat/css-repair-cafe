import { expect, test } from '@playwright/test';
import { editorText, openTicket, replaceCss, runCheck } from './helpers';

test.describe('clipped popover walkthrough', () => {
  test('a learner can fix the popover, compare with the answer and reset', async ({ page }) => {
    await openTicket(page, 'clipped-popover');
    const starter = await editorText(page);
    expect(starter).toContain('overflow: hidden;');

    // 1. The starter fails, and the report says what is in the way.
    let result = await runCheck(page);
    await expect(result).not.toHaveAttribute('data-passed', /.*/);
    await expect(result).toContainText('The whole popover menu can be seen');
    await expect(result).toContainText('shows');

    // 2. Staged hints: one at a time.
    await page.getByTestId('reveal-hint').click();
    await expect(page.getByTestId('hint')).toHaveCount(1);
    await page.getByTestId('reveal-hint').click();
    await expect(page.getByTestId('hint')).toHaveCount(2);
    await expect(page.getByTestId('hint-progress')).toHaveText('2 of 3 revealed');

    // 3. The learner edits the CSS themselves.
    const fixed = starter
      .replace('  /* Keeps the dark header inside the rounded corners. */\n  overflow: hidden;\n', '')
      .replace('  background: #3b2416;\n  color: #fff3e6;', '  border-radius: 18px 18px 0 0;\n  background: #3b2416;\n  color: #fff3e6;');
    expect(fixed).not.toBe(starter);
    await replaceCss(page, fixed);
    result = await runCheck(page);
    await expect(result).toHaveAttribute('data-passed', 'true');
    await expect(page.getByTestId('lesson')).toContainText('What was broken');
    await expect(page.getByTestId('toast')).toContainText('Stamp earned');
    await expect(page.getByTestId('solved-count')).toHaveText('1');
    await expect(page.getByTestId('ticket-clipped-popover')).toHaveAttribute('data-status', 'solved');

    // 4. Compare with the expected result.
    await page.getByTestId('view-split').click();
    await expect(page.getByTestId('preview-mine')).toBeVisible();
    await expect(page.getByTestId('preview-expected')).toBeVisible();
    await page.getByTestId('view-onion').click();
    await expect(page.getByTestId('onion')).toBeVisible();
    await page.getByTestId('view-expected').click();
    await expect(page.getByTestId('preview-expected')).toBeVisible();

    // 5. Reset restores the exact starter source and hides the hints again.
    await page.getByTestId('reset').click();
    expect(await editorText(page)).toBe(starter);
    await expect(page.getByTestId('hint')).toHaveCount(0);
    // The stamp stays on the loyalty card.
    await expect(page.getByTestId('solved-count')).toHaveText('1');
  });

  test('drafts survive a reload', async ({ page }) => {
    await openTicket(page, 'clipped-popover');
    await replaceCss(page, '.card { color: rebeccapurple; }');
    await expect(page.getByTestId('ticket-clipped-popover')).toHaveAttribute('data-status', 'started');
    await page.reload();
    await expect.poll(() => editorText(page)).toBe('.card { color: rebeccapurple; }');
  });

  test('the HTML tab is read-only', async ({ page }) => {
    await openTicket(page, 'clipped-popover');
    await page.getByTestId('tab-html').click();
    const content = page.locator('[data-testid="editor"] .cm-content');
    await expect(content).toContainText('class="popover"');
    await expect(content).toHaveAttribute('contenteditable', 'false');
  });
});

test('every exercise: the starter fails and the poured solution passes', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const ids = await page.locator('[data-testid^="ticket-"]').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-testid')!.replace('ticket-', '')),
  );
  expect(ids.length).toBeGreaterThanOrEqual(9);

  for (const id of ids) {
    await test.step(id, async () => {
      await page.getByTestId(`ticket-${id}`).click();
      await expect(page.getByTestId('workbench')).toHaveAttribute('data-exercise', id);

      const starterResult = await runCheck(page);
      await expect(starterResult, `${id} starter should fail`).not.toHaveAttribute('data-passed', /.*/);

      while (await page.getByTestId('reveal-hint').isVisible()) await page.getByTestId('reveal-hint').click();
      await page.getByTestId('use-solution').click();
      const solved = await runCheck(page);
      await expect(solved, `${id} solution should pass`).toHaveAttribute('data-passed', 'true');
      await expect(solved).not.toHaveAttribute('data-stale', /.*/);
    });
  }
  await expect(page.getByTestId('solved-count')).toHaveText(String(ids.length));
});
