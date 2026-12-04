import { expect, type Page } from '@playwright/test';

/** Opens the café on a given ticket with a clean slate. */
export async function openTicket(page: Page, id: string) {
  await page.goto(`./#ticket/${id}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('workbench')).toHaveAttribute('data-exercise', id);
  await expect(page.locator('[data-testid="editor"] .cm-content')).toBeVisible();
}

/** The current CSS in the editor, straight from CodeMirror's document. */
export async function editorText(page: Page): Promise<string> {
  return page.locator('[data-testid="editor"] .code-editor').evaluate((el) => {
    const view = (el as HTMLElement & { editorView?: { state: { doc: { toString(): string } } } }).editorView;
    if (!view) throw new Error('No CodeMirror view on the editor host');
    return view.state.doc.toString();
  });
}

/** Replaces the whole editor document by typing into CodeMirror. */
export async function replaceCss(page: Page, css: string) {
  const content = page.locator('[data-testid="editor"] .cm-content');
  await content.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(css);
}

export async function runCheck(page: Page) {
  await page.getByTestId('check').click();
  const result = page.getByTestId('check-result');
  await expect(result).toBeVisible();
  return result;
}
