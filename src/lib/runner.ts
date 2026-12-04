/**
 * The check runner that is injected into every sandboxed preview.
 *
 * `installRunner` is serialised with `Function.prototype.toString`, so it must
 * stay self-contained: no imports, no references to outer variables.
 * It talks to the parent page only through `postMessage`.
 */
export function installRunner(): void {
  const SOURCE = 'css-repair-cafe';
  type AnyCheck = {
    type: string;
    label: string;
    selector?: string;
    within?: string;
    sample?: 'all' | 'any';
    min?: number;
    max?: number;
    ratio?: number;
    tolerance?: number;
    scrollY?: number;
    top?: number;
  };
  type Outcome = { pass: boolean; detail: string };

  const describe = (el: Element | null): string => {
    if (!el) return 'nothing (outside the frame)';
    if (el === document.documentElement || el === document.body) return 'the page background';
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '';
    return el.tagName.toLowerCase() + cls;
  };

  const pick = (selector: string): Element => {
    let el: Element | null;
    try {
      el = document.querySelector(selector);
    } catch {
      throw new Error(`"${selector}" is not a valid selector`);
    }
    if (!el) throw new Error(`No element matches "${selector}"`);
    return el;
  };

  const px = (n: number) => `${Math.round(n)}px`;

  const checks: Record<string, (c: AnyCheck) => Outcome> = {
    visible(c) {
      const el = pick(c.selector!);
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return { pass: false, detail: `${describe(el)} has no size` };
      // Keep corner samples inside rounded corners: hit testing follows border-radius.
      const style = getComputedStyle(el);
      const radius = Math.max(
        ...[style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius].map(
          (v) => (v.trim().endsWith('%') ? (parseFloat(v) / 100) * Math.min(r.width, r.height) : parseFloat(v) || 0),
        ),
      );
      const inset = Math.min(3 + radius * 0.35, r.width / 4, r.height / 4);
      const points: Array<[string, number, number]> = [
        ['centre', r.left + r.width / 2, r.top + r.height / 2],
        ['top-left corner', r.left + inset, r.top + inset],
        ['top-right corner', r.right - inset, r.top + inset],
        ['bottom-left corner', r.left + inset, r.bottom - inset],
        ['bottom-right corner', r.right - inset, r.bottom - inset],
      ];
      const misses: string[] = [];
      for (const [name, x, y] of points) {
        const hit = document.elementFromPoint(x, y);
        if (!hit || !(hit === el || el.contains(hit))) misses.push(`${name} shows ${describe(hit)}`);
      }
      const pass = c.sample === 'any' ? misses.length < points.length : misses.length === 0;
      return { pass, detail: pass ? 'Fully visible' : misses.slice(0, 2).join('; ') };
    },
    contained(c) {
      const el = pick(c.selector!);
      const box = c.within ? pick(c.within) : el.parentElement;
      if (!box) return { pass: false, detail: 'Element has no container' };
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const over = Math.max(b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom);
      return over <= 1
        ? { pass: true, detail: `Inside ${describe(box)}` }
        : { pass: false, detail: `Sticks out of ${describe(box)} by ${px(over)}` };
    },
    noOverflow(c) {
      const el = c.selector ? pick(c.selector) : document.scrollingElement ?? document.documentElement;
      const extra = el.scrollWidth - el.clientWidth;
      return extra <= 1
        ? { pass: true, detail: 'No sideways scrolling' }
        : { pass: false, detail: `${c.selector ? describe(el) : 'The page'} scrolls ${px(extra)} sideways` };
    },
    columns(c) {
      let items: Element[];
      try {
        items = Array.from(document.querySelectorAll(c.selector!));
      } catch {
        throw new Error(`"${c.selector}" is not a valid selector`);
      }
      if (items.length === 0) throw new Error(`No element matches "${c.selector}"`);
      const lefts = new Set(items.map((el) => Math.round(el.getBoundingClientRect().left / 4)));
      const n = lefts.size;
      const okMin = c.min === undefined || n >= c.min;
      const okMax = c.max === undefined || n <= c.max;
      const want = c.min !== undefined && c.max !== undefined ? `${c.min}–${c.max}` : c.min !== undefined ? `at least ${c.min}` : `at most ${c.max}`;
      return { pass: okMin && okMax, detail: `${n} column${n === 1 ? '' : 's'} (want ${want})` };
    },
    aspectRatio(c) {
      const el = pick(c.selector!);
      const r = el.getBoundingClientRect();
      if (r.height < 1) return { pass: false, detail: `${describe(el)} has no height` };
      const actual = r.width / r.height;
      const tolerance = c.tolerance ?? 0.02;
      const pass = Math.abs(actual - c.ratio!) / c.ratio! <= tolerance;
      return { pass, detail: `Ratio ${actual.toFixed(2)} (want ${c.ratio!.toFixed(2)})` };
    },
    sticks(c) {
      const el = pick(c.selector!);
      const scroller = document.scrollingElement ?? document.documentElement;
      const before = scroller.scrollTop;
      scroller.scrollTop = c.scrollY!;
      const actual = el.getBoundingClientRect().top;
      const scrolled = scroller.scrollTop;
      scroller.scrollTop = before;
      if (scrolled < c.scrollY! - 1) return { pass: false, detail: `The page only scrolls ${px(scrolled)}` };
      const pass = Math.abs(actual - c.top!) <= 2;
      return { pass, detail: pass ? `Stays ${px(actual)} from the top` : `Top edge at ${px(actual)} after scrolling (want ${px(c.top!)})` };
    },
  };

  const run = (list: AnyCheck[]) =>
    list.map((c) => {
      const fn = checks[c.type];
      if (!fn) return { pass: false, detail: `Unknown check "${c.type}"` };
      try {
        return fn(c);
      } catch (error) {
        return { pass: false, detail: error instanceof Error ? error.message : String(error) };
      }
    });

  window.addEventListener('message', (event) => {
    const data = event.data;
    if (!data || data.source !== SOURCE || data.type !== 'run' || event.source !== window.parent) return;
    const results = run(Array.isArray(data.checks) ? data.checks : []);
    window.parent.postMessage({ source: SOURCE, type: 'result', requestId: data.requestId, results }, '*');
  });

  // setTimeout rather than requestAnimationFrame: browsers pause rAF in
  // off-screen cross-origin frames, and the check runner frames are off-screen.
  // Reading layout in the checks forces a synchronous layout anyway.
  const ready = () => setTimeout(() => window.parent.postMessage({ source: SOURCE, type: 'ready' }, '*'), 0);
  if (document.readyState === 'complete') ready();
  else window.addEventListener('load', ready, { once: true });
}

export const RUNNER_SOURCE = `(${installRunner.toString()})();`;
