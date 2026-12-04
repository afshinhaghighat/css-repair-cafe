import { Fragment, type ReactNode } from 'react';

interface Props {
  hints: readonly string[];
  revealed: number;
  onReveal: () => void;
  onUseSolution: () => void;
  usedSolution: boolean;
}

const STAGES = ['Nudge', 'Pointer', 'Answer'];

/** Renders `inline code` in hint text without pulling in a Markdown parser. */
export function richText(text: string): ReactNode {
  return text.split(/(`[^`]+`)/g).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>,
  );
}

export function HintsPanel({ hints, revealed, onReveal, onUseSolution, usedSolution }: Props) {
  const allShown = revealed >= hints.length;
  return (
    <section className="panel hints" aria-labelledby="hints-title" data-testid="hints">
      <header className="panel__head">
        <h3 id="hints-title">Barista hints</h3>
        <span className="panel__aside" data-testid="hint-progress">
          {revealed} of {hints.length} revealed
        </span>
      </header>
      <ol className="hints__list">
        {hints.map((hint, i) => {
          const shown = i < revealed;
          const stage = STAGES[Math.min(i, STAGES.length - 1)] ?? `Hint ${i + 1}`;
          return (
            <li key={i} className="hint" data-shown={shown || undefined} data-testid={shown ? 'hint' : undefined}>
              <span className="hint__stage">
                {i + 1}. {i === hints.length - 1 ? 'Answer' : stage}
              </span>
              {shown ? <p className="hint__text">{richText(hint)}</p> : <p className="hint__locked">Still steeping…</p>}
            </li>
          );
        })}
      </ol>
      <div className="hints__actions">
        {!allShown ? (
          <button type="button" className="button button--ghost" onClick={onReveal} data-testid="reveal-hint">
            {revealed === 0 ? 'Get a hint' : revealed === hints.length - 1 ? 'Show the answer' : 'Next hint'}
          </button>
        ) : (
          <button type="button" className="button button--ghost" onClick={onUseSolution} data-testid="use-solution" disabled={usedSolution}>
            {usedSolution ? 'Solution poured into the editor' : 'Pour the solution into the editor'}
          </button>
        )}
      </div>
    </section>
  );
}
