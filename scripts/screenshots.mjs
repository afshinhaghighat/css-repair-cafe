// Regenerates the README screenshots from a running preview server:
//   npm run build && npx astro preview --port 4321
//   node scripts/screenshots.mjs [version]
// Bump the version after visual changes so GitHub doesn't serve cached images.
import { chromium } from 'playwright';

const version = process.argv[2] ?? 'v1';
const base = process.env.BASE_URL ?? 'http://localhost:4321/css-repair-cafe/';
const out = (name) => `docs/images/${name}-${version}.png`;

const browser = await chromium.launch();

async function page(options) {
  const context = await browser.newContext({ deviceScaleFactor: 2, ...options });
  const p = await context.newPage();
  await p.goto(base);
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.fonts.ready);
  return p;
}

/** Element screenshots scroll the page, so hide the sticky header and toasts. */
async function hideChrome(p) {
  await p.addStyleTag({ content: '.site-header, .toast { display: none !important; }' });
}

// 1. Hero
{
  const p = await page({ viewport: { width: 1440, height: 860 }, colorScheme: 'light' });
  await p.screenshot({ path: out('hero') });
}

// 2. Workbench: a failing check, two hints and the side-by-side comparison.
{
  const p = await page({ viewport: { width: 1440, height: 1500 }, colorScheme: 'light' });
  await p.getByTestId('check').click();
  await p.getByTestId('check-result').waitFor();
  await p.getByTestId('reveal-hint').click();
  await p.getByTestId('reveal-hint').click();
  await p.getByTestId('view-split').click();
  await p.waitForTimeout(400);
  const bench = p.locator('#workbench');
  await bench.scrollIntoViewIfNeeded();
  await hideChrome(p);
  await p.locator('.cafe').screenshot({ path: out('workbench') });
}

// 3. Solved, after hours (dark mode).
{
  const p = await page({ viewport: { width: 1440, height: 1500 }, colorScheme: 'dark' });
  await p.getByTestId('ticket-modal-under-header').click();
  for (let i = 0; i < 3; i++) await p.getByTestId('reveal-hint').click();
  await p.getByTestId('use-solution').click();
  await p.getByTestId('check').click();
  await p.getByTestId('lesson').waitFor();
  await p.waitForTimeout(600);
  await hideChrome(p);
  await p.locator('.cafe').screenshot({ path: out('solved-dark') });
}

// 4. Phone
{
  const p = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'light' });
  await p.evaluate(() => {
    const top = document.querySelector('[data-testid="workbench"]').getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - 72, behavior: 'instant' });
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: out('phone') });
}

await browser.close();
console.log(`Saved screenshots to docs/images/*-${version}.png`);
