# Expected results

Each image shows the untouched starter on the left (“Your fix”) and the expected result on the right, rendered by the app's own side-by-side view at the exercise's first viewport width. Regenerate them with `npm run snapshots -- <version>` (see the [authoring guide](authoring.md#testing-an-exercise)).

## 1. The clipped popover

**Topic:** overflow · **Difficulty:** 1 of 3 · **Viewports:** 640px

A regular says the “Customise” menu on the flat white card is missing its last options. The list just stops at the bottom of the card.

![Starter and expected result for The clipped popover](images/expected/clipped-popover-v2.png)

**Checks**

- `visible`: The whole popover menu can be seen
- `visible`: “Make it iced” is reachable

**The fix:** Remove `overflow: hidden` from `.card`, then give `.card__head` its own `border-radius: 18px 18px 0 0` so the dark header still follows the rounded corners.

## 2. The receipt that wouldn't wrap

**Topic:** overflow · **Difficulty:** 1 of 3 · **Viewports:** 375px

On phones, the order-tracking link runs straight off the edge of the receipt and drags the whole page sideways.

![Starter and expected result for The receipt that wouldn't wrap](images/expected/runaway-url-v2.png)

**Checks**

- `noOverflow`: The tracking link stays inside the receipt
- `noOverflow`: The page doesn't scroll sideways

**The fix:** Add `overflow-wrap: anywhere;` to `.receipt__link`. (`word-break: break-all` also works, but it breaks every word, not only the ones that don't fit.)

## 3. The row that shoves its button out

**Topic:** overflow · **Difficulty:** 2 of 3 · **Viewports:** 480px

Big orders push the “Reorder” button out of the row, even though the item list is supposed to end in “…”.

![Starter and expected result for The row that shoves its button out](images/expected/flex-squish-v2.png)

**Checks**

- `contained`: The “Reorder” button stays inside its row
- `noOverflow`: Everything in the row fits inside it
- `noOverflow`: The page doesn't scroll sideways

**The fix:** Add `min-width: 0;` to `.order__meta` so the flex item is allowed to shrink and the ellipsis can kick in.

## 4. The sidebar that won't stick

**Topic:** overflow · **Difficulty:** 3 of 3 · **Viewports:** 640px

The brewing guide's “On this page” sidebar has `position: sticky`, but it scrolls away with everything else. Two separate things are stopping it.

![Starter and expected result for The sidebar that won't stick](images/expected/sticky-sidebar-v2.png)

**Checks**

- `sticks`: The sidebar stays 16px from the top while you scroll
- `visible`: The sidebar heading is still visible after scrolling

**The fix:** Change `.shell` to `overflow: clip;` (it still rounds the corners but doesn't create a scroll container) and add `align-self: start;` to `.toc`.

## 5. The modal stuck under the header

**Topic:** stacking · **Difficulty:** 2 of 3 · **Viewports:** 640px

The “Cancel this order?” dialog has `z-index: 1000`, yet the sticky header still covers its top and stays bright above the dimmed backdrop.

![Starter and expected result for The modal stuck under the header](images/expected/modal-under-header-v2.png)

**Checks**

- `visible`: The dialog is fully visible
- `visible`: The backdrop dims the header too

**The fix:** `.content` has `position: relative; z-index: 1`, which traps the modal at level 1, below the header's 10. Remove `z-index: 1` from `.content`.

## 6. The tooltip tug-of-war

**Topic:** stacking · **Difficulty:** 2 of 3 · **Viewports:** 640px

The roast-level tooltip on the House blend card slides under the next card. Someone already tried `z-index: 999` on it. It didn't help.

![Starter and expected result for The tooltip tug-of-war](images/expected/tooltip-tug-of-war-v2.png)

**Checks**

- `visible`: The tooltip can be read in full

**The fix:** Remove `z-index: 1` from `.card` and keep `position: relative`. (Or raise only the card that shows a tooltip: `.card:has(.tip) { z-index: 2; }`.)

## 7. The vanishing latte art

**Topic:** stacking · **Difficulty:** 3 of 3 · **Viewports:** 640px

The designer's foam-swirl circle is supposed to sit behind the headline, on top of the pale green background. It's in the markup, but nobody can see it.

![Starter and expected result for The vanishing latte art](images/expected/vanishing-latte-art-v2.png)

**Checks**

- `visible`: The swirl can be seen on the hero

**The fix:** Add `isolation: isolate;` to `.hero` (or `z-index: 0`). The hero becomes the stacking context, and the swirl sits between its background and its text.

## 8. The menu board that won't fold

**Topic:** responsive · **Difficulty:** 2 of 3 · **Viewports:** 360px, 1024px

The drinks board looks great on the café's big screen, but on a phone it runs off to the right and you have to scroll sideways to find the prices.

![Starter and expected result for The menu board that won't fold](images/expected/grid-blowout-v2.png)

**Checks**

- `noOverflow`: The page doesn't scroll sideways
- `columns`: Tiles stack into one or two columns on a phone (at 360px)
- `columns`: At least three columns on a wide screen (at 1024px)

**The fix:** Use `grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));`. The `min(100%, …)` stops a single track from overflowing on very narrow screens.

## 9. The photo that broke the phone

**Topic:** responsive · **Difficulty:** 1 of 3 · **Viewports:** 375px, 1024px

The new barista-notes article has a lovely latte photo. On phones it's cropped off the side of the screen, and the first “fix” someone tried squashed it.

![Starter and expected result for The photo that broke the phone](images/expected/stubborn-photo-v2.png)

**Checks**

- `noOverflow`: The page doesn't scroll sideways
- `contained`: The photo fits inside the article
- `aspectRatio`: The photo keeps its 16:9 shape

**The fix:** Use `width: 100%; height: auto;` (or `max-width: 100%; height: auto;`) on `.story__photo`. Keep the width and height attributes: they let the browser reserve space before the image loads.
