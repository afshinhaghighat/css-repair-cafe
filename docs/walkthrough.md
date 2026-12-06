# Walkthrough: fixing the clipped popover

This is a reproducible, click-by-click run through the main workflow, using the bundled
`clipped-popover` exercise. It's the same flow the browser test
[`e2e/workflow.spec.ts`](../e2e/workflow.spec.ts) automates.

## 0. Start from a clean slate

Either use the [live demo](https://afshinhaghighat.github.io/css-repair-cafe/#ticket/clipped-popover)
or run it locally:

```sh
npm install
npm run dev
# open http://localhost:4321/css-repair-cafe/#ticket/clipped-popover
```

If you've used the café before, press **Start a fresh card** on the loyalty card to clear saved drafts.

## 1. Read the ticket

> **The customer says** A regular says the “Customise” menu on the flat white card is missing its
> last options. The list just stops at the bottom of the card.
>
> **Done when:** The whole popover menu is visible below the card, and the card keeps its rounded corners.

The preview shows the dark card header and a popover with “Oat milk” and “Extra shot”. “Half sweet”
and “Make it iced” are missing.

## 2. Run the check on the starter

Press **Check my fix** (or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> in the editor):

```text
2 of 2 checks still failing.
✕ The whole popover menu can be seen
  bottom-left corner shows main.page; bottom-right corner shows main.page
✕ “Make it iced” is reachable
  centre shows main.page; top-left corner shows main.page
```

The bottom corners of the popover hit `main.page`, the page background. The popover isn't covered by
another element: it's being cut off.

## 3. Compare with the expected result

Choose **Side by side**. The expected render on the right shows all four options hanging below the card.
**Onion skin** blends the two; drag the slider to see exactly where the menu stops.

## 4. Take a hint (or two)

Press **Get a hint**:

> **1. Nudge** The popover isn't behind anything: it's being cut off exactly at the card's edge.
> Which ancestor decides where its content stops?

Press **Next hint**:

> **2. Pointer** Look at `.card`. `overflow: hidden` clips every descendant at the card's padding box,
> including absolutely positioned ones whose containing block is inside the card.

## 5. Fix it

In `styles.css`, remove these two lines from `.card`:

```css
  /* Keeps the dark header inside the rounded corners. */
  overflow: hidden;
```

The popover appears in full, but the header's square corners now poke out of the rounded card. Add
one line to `.card__head`:

```css
.card__head {
  /* … */
  border-radius: 18px 18px 0 0;
  background: #1a2e05;
}
```

## 6. Check again

```text
Fixed! Every check passed.
✓ The whole popover menu can be seen
  Fully visible
✓ “Make it iced” is reachable
  Fully visible
```

A toast says **Stamp earned!**, the ticket is marked **Fixed**, the loyalty card shows 1 of 9, and
“What was broken” explains the rule:

> Any `overflow` value other than `visible` clips descendants at the element's padding box. An
> absolutely positioned child only escapes when its containing block sits outside the clipping element…

## 7. Try a malformed edit

Type something broken, such as deleting a `}`. The editor marks the line in red, the check panel
warns “Your CSS has 1 syntax problem”, and you can keep typing and checking. Nothing locks up.

## 8. Reset

Press **Reset**. The editor goes back to the exact starter source (byte for byte), the hints are hidden
again and the check result is cleared. Your stamp stays on the loyalty card.

## 9. Confirm isolation

Open another ticket, for example **The menu board that won't fold**. Its code, preview and hints are
untouched by anything you did on the popover. Go back: the popover's draft is exactly as you left it.
