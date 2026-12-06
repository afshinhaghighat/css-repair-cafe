import type { CheckResult } from '../lib/types';
import { richText } from './HintsPanel';
import { Check, X } from 'lucide-react';

export type CheckStatus =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; results: CheckResult[]; passed: boolean; stale: boolean };

interface Props {
  status: CheckStatus;
  onCheck: () => void;
  goal: string;
  multiViewport: boolean;
  lintErrors: number;
}

export function CheckPanel({ status, onCheck, goal, multiViewport, lintErrors }: Props) {
  const running = status.kind === 'running';
  return (
    <section className="panel checks" aria-labelledby="checks-title" data-testid="checks">
      <header className="panel__head">
        <h3 id="checks-title">Quality check</h3>
        <span className="panel__aside">
          <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd>
        </span>
      </header>
      <p className="checks__goal">
        <strong>Done when:</strong> {richText(goal)}
      </p>
      <button type="button" className="button button--primary" onClick={onCheck} disabled={running} data-testid="check">
        {running ? 'Checking…' : 'Check my fix'}
      </button>
      {lintErrors > 0 && (
        <p className="checks__lint" role="note" data-testid="lint-warning">
          Your CSS has {lintErrors} syntax {lintErrors === 1 ? 'problem' : 'problems'}. The browser skips broken declarations, so look for the red marks in the editor.
        </p>
      )}
      <div aria-live="polite">
        {status.kind === 'done' && (
          <div className="checks__result" data-passed={status.passed || undefined} data-stale={status.stale || undefined} data-testid="check-result">
            <p className="checks__verdict">
              {status.passed ? 'Fixed! Every check passed.' : `${status.results.filter((r) => !r.pass).length} of ${status.results.length} checks still failing.`}
              {status.stale && <span className="checks__stale"> Edited since this check.</span>}
            </p>
            <ul className="checks__list">
              {status.results.map((r, i) => (
                <li key={i} data-pass={r.pass || undefined}>
                  <span className="checks__icon" aria-hidden="true">{r.pass ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}</span>
                  <span>
                    <span className="checks__label">
                      {r.label}
                      {multiViewport && <span className="checks__vp"> at {r.viewport}px</span>}
                    </span>
                    <span className="checks__detail">{r.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
