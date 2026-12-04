import { buildSrcdoc, MESSAGE_SOURCE } from './srcdoc';
import { DEFAULT_HEIGHT, type Check, type CheckResult, type Exercise } from './types';

let requestCounter = 0;

/** Which checks apply at a given viewport width. */
export function checksFor(exercise: Exercise, viewport: number): Check[] {
  return exercise.checks.filter((c) => !c.viewports || c.viewports.includes(viewport));
}

/**
 * Renders `css` in a fresh, hidden, sandboxed frame at `viewport` px wide and
 * runs the exercise's checks there. Each run gets its own frame, so nothing
 * leaks between exercises or between attempts.
 */
export function runChecksAt(exercise: Exercise, css: string, viewport: number, timeoutMs = 5000): Promise<CheckResult[]> {
  const checks = checksFor(exercise, viewport);
  if (checks.length === 0) return Promise.resolve([]);

  return new Promise((resolve) => {
    const requestId = `run-${++requestCounter}`;
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.title = 'Check runner';
    frame.dataset.crcRunner = String(viewport);
    Object.assign(frame.style, {
      position: 'fixed',
      left: '-20000px',
      top: '0',
      width: `${viewport}px`,
      height: `${exercise.height ?? DEFAULT_HEIGHT}px`,
      border: '0',
      opacity: '0',
      pointerEvents: 'none',
    });

    const finish = (results: CheckResult[]) => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      frame.remove();
      resolve(results);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== MESSAGE_SOURCE) return;
      if (data.type === 'ready') {
        frame.contentWindow?.postMessage({ source: MESSAGE_SOURCE, type: 'run', requestId, checks }, '*');
      } else if (data.type === 'result' && data.requestId === requestId) {
        const raw = data.results as Array<{ pass: boolean; detail: string }>;
        finish(checks.map((c, i) => ({ label: c.label, viewport, pass: raw[i]?.pass === true, detail: String(raw[i]?.detail ?? '') })));
      }
    };

    const timer = window.setTimeout(
      () => finish(checks.map((c) => ({ label: c.label, viewport, pass: false, detail: 'The preview did not answer in time.' }))),
      timeoutMs,
    );

    window.addEventListener('message', onMessage);
    frame.srcdoc = buildSrcdoc(exercise.html, css);
    document.body.appendChild(frame);
  });
}

/** Runs every check at every viewport the exercise lists. */
export async function runChecks(exercise: Exercise, css: string): Promise<CheckResult[]> {
  const perViewport = await Promise.all(exercise.viewports.map((w) => runChecksAt(exercise, css, w)));
  return perViewport.flat();
}

export function allPassed(results: readonly CheckResult[]): boolean {
  return results.length > 0 && results.every((r) => r.pass);
}
