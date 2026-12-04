# Iframe sandbox constraints

CSS Repair Café renders learner CSS, so every preview has to be safe even when the CSS is broken,
hostile or both. This page explains what the preview can and can't do, and why.

## Two kinds of frames

| Frame | `sandbox` | Scripts | Used for |
| --- | --- | --- | --- |
| Visible previews (“Your fix”, “Expected”, onion skin) | `sandbox=""` | None at all | Showing the layout |
| Check runner frames (hidden, one per viewport per check run) | `sandbox="allow-scripts"` | Only the runner, locked by a nonce | Measuring the layout |

Neither frame gets `allow-same-origin`, so both run in an **opaque origin**. That means a preview
can't read the app's DOM, cookies or `localStorage`, and can't read another preview. Forms, popups,
top-level navigation, downloads and pointer lock are all blocked by the sandbox.

Runner frames are created fresh for every check and removed afterwards, so nothing carries over
between attempts or exercises. They're positioned off-screen with `opacity: 0`, and have exactly the
width of the viewport being tested.

## Content Security Policy

Every preview document carries this policy in a `<meta http-equiv>` tag (see
[`src/lib/srcdoc.ts`](../src/lib/srcdoc.ts)):

```text
default-src 'none';
style-src 'unsafe-inline';
img-src data:;
font-src data:;
script-src 'nonce-<random>';
form-action 'none';
base-uri 'none'
```

- **No network.** `default-src 'none'` blocks `@import`, `url(https://…)` backgrounds, web fonts and
  any other request. Only `data:` images and fonts load. The editor's linter warns about `@import`.
- **Inline styles only.** The exercise CSS is inlined into a `<style>` element.
- **One script.** The runner is the only script, and it carries a nonce that's generated fresh with
  `crypto.getRandomValues` for every document. Inline handlers and injected scripts don't run.

## Escaping learner CSS

Learner CSS is placed inside `<style data-crc="exercise">…</style>`. Before that,
`escapeStyleText` rewrites `</style` to `<\/style` (any case) and `<!--` to `<\!--`, so CSS can't
close the element early and inject markup. A browser test types
`</style><h1 id="pwned">injected</h1><style>` into the editor and checks that no `#pwned` element
appears.

## Talking to the runner

The app and runner exchange messages tagged with `source: "css-repair-cafe"`:

1. The runner posts `{ type: "ready" }` to its parent once the document has loaded.
2. The app answers with `{ type: "run", requestId, checks }`.
3. The runner measures and posts `{ type: "result", requestId, results: [{ pass, detail }] }`.

Both sides check `event.source` (the app only accepts messages from the frame it created; the runner
only accepts messages from its parent). If the runner doesn't answer within 5 seconds, every check
fails with “The preview did not answer in time.”

The runner signals `ready` with `setTimeout`, not `requestAnimationFrame`: browsers pause animation
frames in off-screen cross-origin frames, and the runner frames are off-screen. Reading layout in the
checks forces a synchronous layout anyway.

The runner source is generated from a real TypeScript function (`installRunner` in
[`src/lib/runner.ts`](../src/lib/runner.ts)) with `Function.prototype.toString()`. It must stay
self-contained: no imports and no references to variables outside the function.

## What this means for exercise authors

- Use system fonts and `data:` URIs. Anything else is blocked.
- Don't rely on JavaScript in the markup. There isn't any, and `validateExercise` rejects `<script>`
  and inline handlers.
- Don't rely on hover or focus states for checks: the runner measures a static render.
- Hit tests follow `pointer-events`. An element with `pointer-events: none` can't pass a `visible`
  check, so keep decorative elements hit-testable or use a different check.

## What this means for hosting

The app itself needs no special headers. If you host it behind a strict CSP of your own, allow
`frame-src 'self' about:` (or `blob:`/`data:` as your setup requires) so `srcdoc` frames can render,
and keep `script-src` compatible with Astro's bundled scripts.
