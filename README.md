# CSS Repair Café

[![CI](https://github.com/afshinhaghighat/css-repair-cafe/actions/workflows/ci.yml/badge.svg)](https://github.com/afshinhaghighat/css-repair-cafe/actions/workflows/ci.yml)
[![Pages](https://github.com/afshinhaghighat/css-repair-cafe/actions/workflows/pages.yml/badge.svg)](https://afshinhaghighat.github.io/css-repair-cafe/)
[![License](https://img.shields.io/github/license/afshinhaghighat/css-repair-cafe)](LICENSE)
![Astro](https://img.shields.io/badge/Astro-7-ff5d01)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

**Learn CSS layout debugging by fixing broken examples.**

Clipped popovers, modals stuck under a sticky header, tooltips that slide behind the next card,
grids that blow out on phones. Every one of these bugs is easy to recognise and surprisingly hard
to explain. CSS Repair Café turns them into small, hands-on exercises: you get a broken layout,
a live editor, staged hints, the expected result to compare against, and automatic checks that
measure the real rendered layout to prove your fix works.

**[Open the café →](https://afshinhaghighat.github.io/css-repair-cafe/)**

[![The CSS Repair Café workbench: the clipped popover exercise with a failing check, two hints revealed and the side-by-side comparison](docs/images/workbench-v3.png)](https://afshinhaghighat.github.io/css-repair-cafe/)

## What it's for

- **Learners** who know CSS syntax but get stuck when a layout misbehaves. Each exercise ends with
  the rule worth remembering, not just the fix.
- **Mentors and teams** running a lunch-and-learn or onboarding session: share a link to a ticket
  (`#ticket/clipped-popover`) and let everyone fix it in their own browser.
- **Authors** who want to add their own layout puzzles: an exercise is four small files, and a test
  makes sure the starter really fails and the solution really passes.

## Features

- **9 exercises in 3 topics**: overflow and clipping, stacking and `z-index`, responsive layout.
- **CodeMirror 6 editor** with CSS highlighting and an inline linter for unclosed blocks, stray
  braces, missing colons and unterminated strings or comments. A malformed edit never breaks the editor.
- **Sandboxed previews**: every preview is an `<iframe>` with an opaque origin and a strict
  Content Security Policy. Learner CSS can't reach the page, other exercises or the network.
- **Compare modes**: your fix, the expected result, side by side, or an onion-skin blend slider.
- **Staged hints**: a nudge, a pointer, then the answer, revealed one at a time. After the answer
  you can pour the solution into the editor.
- **Real layout checks** run inside a fresh sandboxed frame at every viewport width the exercise
  lists: hit tests for visibility, containment, horizontal overflow, column counts, aspect ratio
  and sticky offsets. Failures say what got in the way (`bottom-right corner shows main.page`).
- **Isolated progress per exercise**: drafts, hints and stamps are stored per exercise in
  `localStorage`. Changing one exercise can't touch another, and **Reset** restores the exact
  starter source.
- **A loyalty card** with a stamp for every fixed layout, light and dark themes, keyboard
  shortcut <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> to check, and a layout that works on phones.

## Screenshots

| After hours (dark mode), ticket fixed | On a phone |
| --- | --- |
| ![The modal exercise solved in dark mode, with passing checks, all hints and the “What was broken” note](docs/images/solved-dark-v3.png) | ![The workbench on a phone](docs/images/phone-v3.png) |

## Quickstart

You need Node.js 22 or newer.

```sh
git clone https://github.com/afshinhaghighat/css-repair-cafe.git
cd css-repair-cafe
npm install
npm run dev
```

Open <http://localhost:4321/css-repair-cafe/> and pick a ticket.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm test` | Unit tests: linter, sandbox document, store isolation, exercise validation |
| `npm run test:e2e` | Browser tests with Playwright (builds and serves the site first) |
| `npm run check` | Type-check Astro, TypeScript and TSX files |
| `npm run exercises:check` | Validate every exercise folder |

The site is built for `/css-repair-cafe/` (GitHub Pages). To host it at the root of a domain, build
with `BASE_PATH=/ npm run build`.

## Worked example: the clipped popover

The first ticket is a café menu card whose “Customise” popover is cut off at the bottom of the card.

1. Open [`#ticket/clipped-popover`](https://afshinhaghighat.github.io/css-repair-cafe/#ticket/clipped-popover)
   and press **Check my fix** without changing anything. Expected output:

   ```text
   2 of 2 checks still failing.
   ✕ The whole popover menu can be seen
     bottom-left corner shows main.page; bottom-right corner shows main.page
   ✕ “Make it iced” is reachable
     centre shows main.page; top-left corner shows main.page
   ```

   The corners of the popover hit the page background, not the popover. Something is clipping it.

2. Reveal hints until you spot the culprit: `.card { overflow: hidden; }`, which clips every
   descendant at the card's edge.

3. Fix it in the editor: delete `overflow: hidden;` from `.card` and add
   `border-radius: 18px 18px 0 0;` to `.card__head` so the dark header keeps its rounded corners.

4. Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd>. Expected output:

   ```text
   Fixed! Every check passed.
   ✓ The whole popover menu can be seen
     Fully visible
   ✓ “Make it iced” is reachable
     Fully visible
   ```

   A stamp lands on your loyalty card and the “What was broken” note explains the rule.

5. Switch to **Side by side** or **Onion skin** to compare with the expected result, then press
   **Reset**: the editor goes back to the exact starter CSS and the hints are hidden again.

The full click-by-click version is in [docs/walkthrough.md](docs/walkthrough.md).

## How it works

```text
exercises/<id>/            buildSrcdoc()              sandboxed <iframe>          app
exercise.json  ─┐          ┌──────────────────┐       ┌────────────────────┐
index.html     ─┼─ Vite ──▶│ CSP meta + base  │──────▶│ opaque origin      │
starter.css    ─┤  ?raw    │ escaped learner  │       │ runner (nonce)     │── postMessage ──▶ results
solution.css   ─┘          │ CSS + markup     │       │ measures layout    │
                           └──────────────────┘       └────────────────────┘
```

- **Exercises are files.** Each folder in [`exercises/`](exercises) holds `exercise.json`
  (story, hints, checks), `index.html`, `starter.css` and `solution.css`. Vite inlines them at build
  time with `import.meta.glob`, so the site is fully static.
- **Previews are sandboxed.** The visible previews use an empty `sandbox` attribute (no scripts at
  all). The check runner frames use `sandbox="allow-scripts"` without `allow-same-origin`, and a CSP
  of `default-src 'none'` that only allows inline styles, `data:` images and the one runner script
  carrying a fresh random nonce. Learner CSS is escaped so it can't close the `<style>` element.
- **Checks measure real layout.** For each viewport width, the app creates a hidden frame of that
  size, sends the checks with `postMessage`, and the runner answers with pass/fail and a detail
  line. It uses `elementFromPoint` hit tests, `getBoundingClientRect`, `scrollWidth` and scrolling,
  so any correct fix passes, not just the reference solution.
- **State is per exercise.** [`ExerciseStore`](src/lib/store.ts) keeps one frozen record per
  exercise and writes it under its own `localStorage` key. The workbench is remounted with
  `key={exercise.id}` when you switch tickets, so editors, previews and check results never leak.

More detail: [iframe sandbox constraints](docs/sandbox.md).

## Write your own exercise

Create a folder in `exercises/` with four files and it appears on the menu:

```text
exercises/my-bug/
├── exercise.json   id, title, category, difficulty, brief, goal, hints, explanation, viewports, checks
├── index.html      the markup (no scripts, no external resources)
├── starter.css     the broken styles the learner starts with
└── solution.css    the expected result
```

```json
{
  "id": "my-bug",
  "title": "The thing that breaks",
  "category": "overflow",
  "difficulty": 2,
  "order": 10,
  "brief": "What the customer complains about.",
  "goal": "What fixed looks like.",
  "hints": ["A nudge", "A pointer", "The answer"],
  "explanation": "The rule worth remembering.",
  "viewports": [640],
  "checks": [{ "type": "visible", "selector": ".popover", "label": "The popover can be seen" }]
}
```

Then run `npm test` (schema and lint checks) and `npm run test:e2e` (the starter must fail and the
solution must pass in a real browser). The [authoring guide](docs/authoring.md) covers every field
and check type, and [expected results](docs/expected-results.md) shows the starter and expected
render of every bundled exercise.

## Acceptance checks

These are covered by the browser tests in [`e2e/`](e2e) and can be reproduced from a clean checkout:

```sh
npm ci
npx playwright install chromium
npm run test:e2e
```

| Acceptance criterion | Test |
| --- | --- |
| A learner can fix a clipped popover, compare the answer and reset the exercise | `workflow.spec.ts` › clipped popover walkthrough |
| Changing one exercise cannot modify another exercise's code or preview | `isolation.spec.ts` › changing one exercise… |
| A malformed edit leaves the editor usable; reset restores the exact starter | `isolation.spec.ts` › a malformed edit… |
| Every exercise's starter fails and its solution passes | `workflow.spec.ts` › every exercise… |
| Learner CSS can't inject markup into the preview | `isolation.spec.ts` › previews are sandboxed… |

Expected result: `9 passed`.

## Known limitations

- Checks run in the browser you're using, so subpixel and font differences between browsers can
  matter for very tight layouts. The bundled exercises leave generous margins and are tested in
  Chromium.
- The markup is read-only by design: exercises are about CSS. Inline scripts and external resources
  (fonts, images, `@import`) are blocked in the preview, so exercises use system fonts and `data:` URIs.
- The linter is intentionally small. It catches the typos that make browsers silently drop CSS, not
  unknown properties or invalid values.
- Progress lives in `localStorage` in one browser. There are no accounts and nothing is sent anywhere.

## Tech

[Astro 7](https://astro.build) with a single React 19 island, [CodeMirror 6](https://codemirror.net),
TypeScript in strict mode, Vitest and Playwright. The font is Open Sans.

## Changelog and versions

Every merged change is logged in [CHANGELOG.md](CHANGELOG.md), and each version is tagged with a [GitHub release](https://github.com/afshinhaghighat/css-repair-cafe/releases). Fixes are patch releases and new features are minor releases; while the version is 0.x, a breaking change is a minor release marked **Breaking:** in the changelog. Each pull request adds a changeset (`npx changeset`); see [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE) © [Afshin Haghighatnia](https://afshin.dev)
