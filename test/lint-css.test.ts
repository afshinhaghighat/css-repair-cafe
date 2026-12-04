import { describe, expect, it } from 'vitest';
import { lintCss, positionOf } from '../src/lib/lint-css';

const messages = (css: string) => lintCss(css).map((d) => d.message);

describe('lintCss', () => {
  it('accepts valid CSS, including nesting, at-rules and data URIs', () => {
    const css = `@media (max-width: 600px) {
  .card { overflow: visible; }
}
.a { background: url(data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=); }
.b { --gap: ; content: "a;b{}"; }
.c { &:hover { color: red; } }
/* a } comment ; */`;
    expect(lintCss(css)).toEqual([]);
  });

  it('flags a block that is never closed', () => {
    const d = lintCss('.card { color: red;');
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ from: 6, severity: 'error' });
    expect(d[0].message).toMatch(/never closed/);
  });

  it('flags a stray closing brace', () => {
    expect(messages('.a { color: red; } }')).toEqual(['Unexpected } with no matching {.']);
  });

  it('flags a declaration without a colon', () => {
    const d = lintCss('.a { color red; }');
    expect(d[0].message).toBe('"color red" is missing a colon, so the browser drops it.');
    expect(d[0].from).toBe(5);
  });

  it('flags unterminated comments and strings', () => {
    expect(messages('.a { color: red; } /* oops')).toEqual(['Comment is never closed with */, so everything after it is ignored.']);
    expect(messages('.a { content: "oops; }\n.b { color: red; }')).toContain('String is never closed.');
  });

  it('warns about empty values and odd property names', () => {
    expect(lintCss('.a { color: ; }')[0]).toMatchObject({ severity: 'warning', message: '"color" has an empty value.' });
    expect(lintCss('.a { col*r: red; }')[0]).toMatchObject({ severity: 'warning' });
  });

  it('flags text outside any rule and blocks without a selector', () => {
    expect(messages('color: red;')).toEqual(['This text is outside any rule, so the browser ignores it.']);
    expect(messages('{ color: red; }')).toEqual(['This block has no selector in front of it.']);
  });

  it('warns that @import is blocked in the sandbox', () => {
    expect(messages('@import url(x.css);')).toEqual(['@import is blocked inside the sandboxed preview.']);
  });

  it('never throws on random input', () => {
    const chars = '{}();:"\'/*\\ab\n @';
    for (let n = 0; n < 500; n++) {
      let s = '';
      for (let i = 0; i < 40; i++) s += chars[Math.floor(Math.random() * chars.length)];
      expect(() => lintCss(s)).not.toThrow();
    }
  });

  it('converts offsets to line and column', () => {
    expect(positionOf('a\nbc\nd', 4)).toEqual({ line: 2, column: 3 });
  });
});
