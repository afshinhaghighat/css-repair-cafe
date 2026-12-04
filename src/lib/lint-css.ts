export interface CssDiagnostic {
  from: number;
  to: number;
  severity: 'error' | 'warning';
  message: string;
}

/**
 * A small, forgiving CSS checker for the editor.
 *
 * Browsers silently drop broken CSS, which is exactly what makes layout bugs
 * hard to spot. This walks the source once and points at the usual typos:
 * unclosed blocks, stray braces, unterminated strings or comments, and
 * declarations that are missing their colon. It never throws, so a
 * half-typed edit can't break the editor.
 */
export function lintCss(source: string): CssDiagnostic[] {
  const out: CssDiagnostic[] = [];
  const opens: number[] = [];
  let segmentStart = 0;
  let parens = 0;
  let i = 0;

  const flushDeclaration = (end: number) => {
    if (opens.length === 0) {
      const stray = stripComments(source.slice(segmentStart, end));
      if (stray.trim()) {
        const from = segmentStart + leading(stray);
        out.push({ from, to: end, severity: 'error', message: 'This text is outside any rule, so the browser ignores it.' });
      }
      return;
    }
    checkDeclaration(source, segmentStart, end, out);
  };

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === '/' && next === '*') {
      const close = source.indexOf('*/', i + 2);
      if (close === -1) {
        out.push({ from: i, to: source.length, severity: 'error', message: 'Comment is never closed with */, so everything after it is ignored.' });
        return finish(out, source, opens);
      }
      i = close + 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const end = scanString(source, i);
      if (end === -1) {
        const lineEnd = indexOrEnd(source, '\n', i);
        out.push({ from: i, to: lineEnd, severity: 'error', message: 'String is never closed.' });
        i = lineEnd;
        continue;
      }
      i = end + 1;
      continue;
    }

    if (ch === '\\') {
      i += 2;
      continue;
    }

    if (ch === '(') parens++;
    else if (ch === ')' && parens > 0) parens--;
    else if (ch === ';' && parens > 0) {
      // Semicolons inside url(data:...;base64,...) belong to the value.
      i++;
      continue;
    }

    if (ch === '{') {
      parens = 0;
      const prelude = source.slice(segmentStart, i);
      if (!prelude.trim()) {
        out.push({ from: i, to: i + 1, severity: 'error', message: 'This block has no selector in front of it.' });
      }
      opens.push(i);
      segmentStart = i + 1;
    } else if (ch === '}') {
      parens = 0;
      if (opens.length === 0) {
        out.push({ from: i, to: i + 1, severity: 'error', message: 'Unexpected } with no matching {.' });
      } else {
        flushDeclaration(i);
        opens.pop();
      }
      segmentStart = i + 1;
    } else if (ch === ';') {
      if (opens.length > 0) flushDeclaration(i);
      else if (!/^\s*@/.test(source.slice(segmentStart, i))) flushDeclaration(i);
      else checkAtStatement(source, segmentStart, i, out);
      segmentStart = i + 1;
    }
    i++;
  }

  if (opens.length === 0) flushDeclaration(source.length);
  else checkDeclaration(source, segmentStart, source.length, out);
  return finish(out, source, opens);
}

function finish(out: CssDiagnostic[], source: string, opens: number[]): CssDiagnostic[] {
  for (const open of opens) {
    out.push({ from: open, to: open + 1, severity: 'error', message: 'This { is never closed. Add a } to end the rule.' });
  }
  void source;
  return out.sort((a, b) => a.from - b.from);
}

function checkDeclaration(source: string, start: number, end: number, out: CssDiagnostic[]) {
  const text = stripComments(source.slice(start, end));
  if (!text.trim()) return;
  const from = start + leading(text);
  const to = start + text.trimEnd().length;
  // A nested rule's prelude ends in "{" and never reaches here, so this is a declaration.
  const colon = text.indexOf(':');
  if (colon === -1) {
    out.push({ from, to, severity: 'error', message: `"${text.trim()}" is missing a colon, so the browser drops it.` });
    return;
  }
  const property = text.slice(0, colon).trim();
  const value = text.slice(colon + 1).trim();
  if (!property) {
    out.push({ from, to, severity: 'error', message: 'Declaration has no property name.' });
  } else if (!/^(--[\w-]+|-?[a-zA-Z][\w-]*)$/.test(property)) {
    out.push({ from, to: from + property.length, severity: 'warning', message: `"${property}" doesn't look like a CSS property name.` });
  }
  if (!value && !property.startsWith('--')) {
    out.push({ from, to, severity: 'warning', message: `"${property}" has an empty value.` });
  }
}

function checkAtStatement(source: string, start: number, end: number, out: CssDiagnostic[]) {
  const text = source.slice(start, end);
  if (/^\s*@import\b/i.test(text)) {
    const from = start + leading(text);
    out.push({ from, to: end, severity: 'warning', message: '@import is blocked inside the sandboxed preview.' });
  }
}

function scanString(source: string, start: number): number {
  const quote = source[start];
  for (let i = start + 1; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '\n') return -1;
    if (ch === quote) return i;
  }
  return -1;
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
}

function leading(text: string): number {
  return text.length - text.trimStart().length;
}

function indexOrEnd(source: string, needle: string, from: number): number {
  const found = source.indexOf(needle, from);
  return found === -1 ? source.length : found;
}

/** 1-based line and column for an offset, for messages outside the editor. */
export function positionOf(source: string, offset: number): { line: number; column: number } {
  const before = source.slice(0, offset);
  const line = before.split('\n').length;
  const column = offset - before.lastIndexOf('\n');
  return { line, column };
}
