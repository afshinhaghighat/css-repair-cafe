# Changelog

All notable changes to this project are recorded here, one entry per release. Versions follow [Semantic Versioning](https://semver.org): fixes are patch releases and new features are minor releases. While the version is 0.x, breaking changes bump the minor version and are marked **Breaking:**. How releases are made is described in [RELEASING.md](RELEASING.md).

## [0.1.1](https://github.com/afshinhaghighat/css-repair-cafe/releases/tag/v0.1.1) - 2026-12-11

### Fixes and improvements

- Demo: refreshed color palette (matcha green with pink accents) and typography (Open Sans). ([#8](https://github.com/afshinhaghighat/css-repair-cafe/pull/8))

- Workbench: ticket category headings stand out more in the sidebar ([#7](https://github.com/afshinhaghighat/css-repair-cafe/pull/7)) ([#8](https://github.com/afshinhaghighat/css-repair-cafe/pull/8))

## [0.1.0](https://github.com/afshinhaghighat/css-repair-cafe/releases/tag/v0.1.0) - 2026-12-04

First release.

- Nine exercises across overflow and clipping, stacking and `z-index`, and responsive layout.
- CodeMirror 6 editor with an inline CSS linter; a read-only markup tab.
- Sandboxed previews with a strict CSP; compare modes: your fix, expected, side by side, onion skin.
- Layout checks (`visible`, `contained`, `noOverflow`, `columns`, `aspectRatio`, `sticks`) measured in
  fresh sandboxed frames at every exercise viewport.
- Staged hints with an option to pour in the solution; per-exercise drafts and a loyalty card of stamps.
- Exercise schema validation, unit tests and Playwright browser tests; GitHub Pages deployment.
