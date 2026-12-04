import { describe, expect, it } from 'vitest';
import { buildSrcdoc, escapeStyleText, previewCsp } from '../src/lib/srcdoc';
import { RUNNER_SOURCE } from '../src/lib/runner';

describe('buildSrcdoc', () => {
  it('locks the preview down with a strict CSP', () => {
    const csp = previewCsp('abc');
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'nonce-abc'");
    expect(csp).not.toContain('unsafe-eval');
  });

  it('includes the markup, the CSS and a nonce-locked runner', () => {
    const doc = buildSrcdoc('<p class="x">hi</p>', '.x { color: red; }', { nonce: 'n1' });
    expect(doc).toContain('<p class="x">hi</p>');
    expect(doc).toContain('.x { color: red; }');
    expect(doc).toContain('<script nonce="n1">');
    expect(doc.indexOf('<script')).toBeGreaterThan(doc.indexOf('<p class="x">'));
  });

  it('can leave the runner out for plain previews', () => {
    expect(buildSrcdoc('<p></p>', '', { runner: false })).not.toContain('<script');
  });

  it('uses a fresh random nonce by default', () => {
    const nonce = (s: string) => /nonce="([0-9a-f]+)"/.exec(s)?.[1];
    const a = nonce(buildSrcdoc('', ''));
    const b = nonce(buildSrcdoc('', ''));
    expect(a).toMatch(/^[0-9a-f]{24}$/);
    expect(a).not.toBe(b);
  });

  it('stops CSS from closing the style element', () => {
    expect(escapeStyleText('</style><script>alert(1)</script>')).toBe('<\\/style><script>alert(1)</script>');
    expect(escapeStyleText('</STYLE >')).toBe('<\\/STYLE >');
    const doc = buildSrcdoc('', '</style><h1>x</h1>', { nonce: 'n' });
    expect(doc.match(/<\/style>/g)).toHaveLength(2); // base + exercise, nothing extra
  });
});

describe('runner source', () => {
  it('is a self-invoking, self-contained function', () => {
    expect(RUNNER_SOURCE.startsWith('(')).toBe(true);
    expect(RUNNER_SOURCE.trimEnd().endsWith(')();')).toBe(true);
    expect(() => new Function(RUNNER_SOURCE)).not.toThrow();
    expect(RUNNER_SOURCE).not.toMatch(/\bimport\b|\brequire\(/);
  });
});
