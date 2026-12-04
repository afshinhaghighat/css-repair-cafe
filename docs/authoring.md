# Exercise authoring guide

An exercise is a folder in [`exercises/`](../exercises) with four files. Add a folder, run the tests,
and it shows up on the menu. No registration step, no code changes.

```text
exercises/clipped-popover/
├── exercise.json
├── index.html
├── starter.css
└── solution.css
```

## Writing a good exercise

1. **Start from a real complaint.** “The menu is cut off at the bottom of the card” teaches more than
   “fix the overflow”. The `brief` is what the customer says, not the diagnosis.
2. **One rule per exercise.** If you want to combine two causes (like the sticky sidebar, which
   needs both `overflow: clip` and `align-self: start`), say so in the brief and give it difficulty 3.
3. **Make the starter believable.** Leave the culprit where a real codebase would have it, with the
   comment someone would have written (`/* Keeps the dark header inside the rounded corners. */`).
4. **Keep the solution minimal.** The diff between `starter.css` and `solution.css` should be the
   fix and nothing else. Learners compare against it.
5. **Check outcomes, not answers.** Checks measure layout, so any correct fix passes. Don't check for
   a specific property value unless that *is* the outcome.
6. **Stage the hints.** Hint 1 is a nudge (where to look), hint 2 names the mechanism, the last
   hint is the answer. The UI labels them Nudge, Pointer and Answer.

## `exercise.json`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Kebab-case slug. Must match the folder name. Used in URLs: `#ticket/<id>`. |
| `title` | string | Shown on the ticket and the chalkboard (“The ” is dropped there). |
| `category` | `"overflow"` \| `"stacking"` \| `"responsive"` | Groups the ticket list. |
| `difficulty` | `1` \| `2` \| `3` | Shown as coffee beans: easy, medium, tricky. |
| `order` | number | Sort order across all exercises. Must be unique. |
| `brief` | string | The customer's complaint. Supports `` `inline code` ``. |
| `goal` | string | What “fixed” looks like, shown as “Done when”. |
| `hints` | string[] | At least two. The last one is treated as the answer. |
| `explanation` | string | Shown after the checks pass: the rule worth remembering. |
| `viewports` | number[] | Widths in px (240 to 1600). Checks run at every width; the first is the default preview width. |
| `height` | number | Optional preview height in px. Defaults to 440. Must be at least 200. |
| `checks` | Check[] | At least one. See below. |

Every check has a `label` (the sentence the learner sees) and an optional `viewports` array that
restricts it to some of the exercise's widths.

## Check types

| Type | Fields | Passes when |
| --- | --- | --- |
| `visible` | `selector`, `sample?` | Hit tests at the centre and four inset corners of the element land on the element or one of its descendants. Catches clipping (`overflow`), elements painted on top (`z-index`) and anything outside the frame. `sample: "any"` passes if at least one point hits. Corner points are inset by the element's border radius. |
| `contained` | `selector`, `within?` | The element's border box sits inside the container's box (1px tolerance). `within` defaults to the parent element. |
| `noOverflow` | `selector?` | The element (or the whole page, when there's no selector) doesn't scroll sideways: `scrollWidth - clientWidth <= 1`. |
| `columns` | `selector`, `min?`, `max?` | The number of distinct left edges among all matching elements is within range. Needs `min`, `max` or both. |
| `aspectRatio` | `selector`, `ratio`, `tolerance?` | Rendered width ÷ height is within `tolerance` (default 2%) of `ratio`. |
| `sticks` | `selector`, `scrollY`, `top` | After scrolling the page to `scrollY`, the element's top edge is within 2px of `top`. |

A missing element or invalid selector fails the check with a message instead of throwing, so a
learner who renames a class gets a clear report.

### Examples

```json
{ "type": "visible", "selector": ".modal__dialog", "label": "The dialog is fully visible" }
{ "type": "contained", "selector": ".order__btn", "within": ".order", "label": "The button stays inside its row" }
{ "type": "noOverflow", "label": "The page doesn't scroll sideways" }
{ "type": "columns", "selector": ".tile", "min": 3, "viewports": [1024], "label": "At least three columns on a wide screen" }
{ "type": "aspectRatio", "selector": ".story__photo", "ratio": 1.7778, "label": "The photo keeps its 16:9 shape" }
{ "type": "sticks", "selector": ".toc", "scrollY": 400, "top": 16, "label": "The sidebar stays 16px from the top" }
```

## `index.html`

The markup goes inside the preview's `<body>`. Rules (enforced by `validateExercise`):

- No `<script>` and no inline event handlers (`onclick=…`). The preview blocks them anyway.
- No external resources (`src="https://…"`, `href="//…"`). Use `data:` URIs for images, like the
  latte photo in `stubborn-photo`.
- Use system fonts. Web fonts can't load inside the sandbox.

The preview adds a small base stylesheet before yours: `box-sizing: border-box` on everything,
`body { margin: 0 }` and a system font stack.

## `starter.css` and `solution.css`

- Both must pass the built-in linter with no warnings (the unit tests check this).
- They must differ.
- Keep them readable: they're what the learner edits and compares against.

## Testing an exercise

```sh
npm test            # schema, lint and uniqueness checks for every folder
npm run test:e2e    # in a real browser: the starter must fail, the poured solution must pass
```

The browser test opens every ticket, runs the checks on the starter (expecting at least one
failure), reveals every hint, pours the solution and runs the checks again (expecting all to pass).
If your starter accidentally passes, or your solution fails at one of the viewports, this is where
you'll find out.

To see the failure details while authoring, run `npm run dev`, open your ticket and press **Check my
fix**: each failing check tells you what it found (`top-right corner shows article.card`).

Finally, regenerate the expected-result snapshots for the docs:

```sh
npm run build && npx astro preview --port 4321 &
npm run snapshots -- v2
```

Bump the version suffix whenever images change, so GitHub doesn't serve a cached copy.
