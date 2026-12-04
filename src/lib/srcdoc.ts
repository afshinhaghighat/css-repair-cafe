import { RUNNER_SOURCE } from './runner';

/** The message channel name shared by the app and the preview runner. */
export const MESSAGE_SOURCE = 'css-repair-cafe';

/**
 * Content Security Policy for the preview document. Combined with
 * `sandbox="allow-scripts"` (no `allow-same-origin`) the preview runs in an
 * opaque origin, can't read the app's storage or DOM, can't load anything
 * from the network and can only run the runner script carrying the nonce.
 */
export function previewCsp(nonce: string): string {
  return [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    'img-src data:',
    'font-src data:',
    `script-src 'nonce-${nonce}'`,
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
}

/** Stops learner CSS from closing the <style> element and injecting markup. */
export function escapeStyleText(css: string): string {
  return css.replace(/<\/(style)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

export interface SrcdocOptions {
  /** Include the check runner. Defaults to true. */
  runner?: boolean;
  /** Override the nonce (handy for tests). */
  nonce?: string;
}

const BASE_CSS = `*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}`;

export function makeNonce(): string {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Builds the complete `srcdoc` for a sandboxed preview frame. */
export function buildSrcdoc(html: string, css: string, options: SrcdocOptions = {}): string {
  const nonce = options.nonce ?? makeNonce();
  const runner = options.runner !== false ? `<script nonce="${nonce}">${RUNNER_SOURCE}</script>` : '';
  return [
    '<!doctype html>',
    '<html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${previewCsp(nonce)}">`,
    `<style data-crc="base">${BASE_CSS}</style>`,
    `<style data-crc="exercise">${escapeStyleText(css)}</style>`,
    '</head><body>',
    html,
    runner,
    '</body></html>',
  ].join('');
}
