// Renders "starter vs expected" snapshots for every exercise into
// docs/images/expected/, used by docs/expected-results.md.
//   npm run build && npx astro preview --port 4321
//   node scripts/snapshots.mjs [version]
import { chromium } from 'playwright';

const version = process.argv[2] ?? 'v1';
const base = process.env.BASE_URL ?? 'http://localhost:4321/css-repair-cafe/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1400 }, deviceScaleFactor: 2, colorScheme: 'light' });
await page.goto(base);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.addStyleTag({ content: '.site-header, .toast { display: none !important; } .pane--preview { align-self: start; } .stage { flex: none; }' });

const ids = await page.locator('[data-testid^="ticket-"]').evaluateAll((els) => els.map((el) => el.dataset.testid.replace('ticket-', '')));
for (const id of ids) {
  await page.getByTestId(`ticket-${id}`).click();
  await page.getByTestId('view-split').click();
  await page.waitForTimeout(500);
  await page.getByTestId('stage').screenshot({ path: `docs/images/expected/${id}-${version}.png` });
  console.log(`docs/images/expected/${id}-${version}.png`);
}
await browser.close();
