import { useCallback, useEffect, useRef, useState } from 'react';
import { allPassed, runChecks } from '../lib/check';
import type { ExerciseStore } from '../lib/store';
import { CATEGORY_LABELS, DEFAULT_HEIGHT, type Exercise } from '../lib/types';
import { Beans } from './Beans';
import { CheckPanel, type CheckStatus } from './CheckPanel';
import { CodeEditor } from './CodeEditor';
import { HintsPanel, richText } from './HintsPanel';
import { PreviewFrame } from './PreviewFrame';

type View = 'mine' | 'expected' | 'split' | 'onion';

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'mine', label: 'Your fix' },
  { id: 'expected', label: 'Expected' },
  { id: 'split', label: 'Side by side' },
  { id: 'onion', label: 'Onion skin' },
];

interface Props {
  exercise: Exercise;
  number: number;
  store: ExerciseStore;
  onSolved: (id: string) => void;
}

/**
 * Everything for one exercise. The parent mounts it with `key={exercise.id}`,
 * so editor, preview, compare and check state all start fresh per exercise.
 */
export function Workbench({ exercise, number, store, onSolved }: Props) {
  const state = store.get(exercise.id);
  const [tab, setTab] = useState<'css' | 'html'>('css');
  const [view, setView] = useState<View>('mine');
  const [viewport, setViewport] = useState(exercise.viewports[0]);
  const [onion, setOnion] = useState(50);
  const [lintErrors, setLintErrors] = useState(0);
  const [status, setStatus] = useState<CheckStatus>({ kind: 'idle' });
  const checkedCss = useRef<string | null>(null);
  const height = exercise.height ?? DEFAULT_HEIGHT;
  const dirty = store.isDirty(exercise.id);

  // Mark results stale as soon as the CSS changes after a check.
  useEffect(() => {
    setStatus((s) => (s.kind === 'done' ? { ...s, stale: checkedCss.current !== state.css } : s));
  }, [state.css]);

  const check = useCallback(async () => {
    const css = store.get(exercise.id).css;
    setStatus({ kind: 'running' });
    const results = await runChecks(exercise, css);
    const passed = allPassed(results);
    checkedCss.current = css;
    setStatus({ kind: 'done', results, passed, stale: store.get(exercise.id).css !== css });
    if (passed && !store.get(exercise.id).solved) {
      store.markSolved(exercise.id, true);
      onSolved(exercise.id);
    }
  }, [exercise, store, onSolved]);

  const reset = () => {
    store.reset(exercise.id);
    checkedCss.current = null;
    setStatus({ kind: 'idle' });
  };

  const passedNow = status.kind === 'done' && status.passed && !status.stale;

  return (
    <article className="bench" data-testid="workbench" data-exercise={exercise.id}>
      <header className="bench__head">
        <div className="bench__ticket">
          <span className="chip">{CATEGORY_LABELS[exercise.category]}</span>
          <span className="bench__no">Ticket No. {String(number).padStart(2, '0')}</span>
          <Beans level={exercise.difficulty} />
          {state.solved && (
            <span className="bench__fixed" data-testid="fixed-stamp">
              Fixed
            </span>
          )}
        </div>
        <h2 className="bench__title">{exercise.title}</h2>
        <p className="bench__brief">
          <span className="bench__says">The customer says</span> {richText(exercise.brief)}
        </p>
      </header>

      <div className="bench__grid">
        <section className="pane pane--editor" aria-label="Code">
          <div className="pane__bar">
            <div className="tabs" role="tablist" aria-label="Files">
              <button type="button" role="tab" aria-selected={tab === 'css'} className="tab" onClick={() => setTab('css')} data-testid="tab-css">
                styles.css <span className="tab__hint">editable</span>
              </button>
              <button type="button" role="tab" aria-selected={tab === 'html'} className="tab" onClick={() => setTab('html')} data-testid="tab-html">
                index.html <span className="tab__hint">read-only</span>
              </button>
            </div>
            <button type="button" className="button button--small" onClick={reset} disabled={!dirty && state.hintsRevealed === 0} data-testid="reset">
              Reset
            </button>
          </div>
          <div className="pane__body" data-testid="editor">
            {tab === 'css' ? (
              <CodeEditor
                key="css"
                language="css"
                label={`CSS for ${exercise.title}`}
                value={state.css}
                onChange={(css) => store.setCss(exercise.id, css)}
                onDiagnostics={setLintErrors}
                onSubmit={check}
              />
            ) : (
              <CodeEditor key="html" language="html" label={`Markup for ${exercise.title}`} value={exercise.html} readOnly />
            )}
          </div>
        </section>

        <section className="pane pane--preview" aria-label="Preview">
          <div className="pane__bar">
            <div className="tabs" role="tablist" aria-label="Preview mode">
              {VIEWS.map((v) => (
                <button key={v.id} type="button" role="tab" aria-selected={view === v.id} className="tab" onClick={() => setView(v.id)} data-testid={`view-${v.id}`}>
                  {v.label}
                </button>
              ))}
            </div>
            {exercise.viewports.length > 1 && (
              <div className="viewports" role="group" aria-label="Viewport width">
                {exercise.viewports.map((w) => (
                  <button key={w} type="button" className="vp" aria-pressed={viewport === w} onClick={() => setViewport(w)} data-testid={`vp-${w}`}>
                    {w}px
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className={`stage stage--${view}`} data-testid="stage">
            {(view === 'mine' || view === 'split') && (
              <figure className="stage__frame">
                <figcaption>Your fix · {viewport}px</figcaption>
                <PreviewFrame html={exercise.html} css={state.css} width={viewport} height={height} title={`Your fix for ${exercise.title}`} testId="preview-mine" />
              </figure>
            )}
            {(view === 'expected' || view === 'split') && (
              <figure className="stage__frame stage__frame--expected">
                <figcaption>Expected · {viewport}px</figcaption>
                <PreviewFrame html={exercise.html} css={exercise.solutionCss} width={viewport} height={height} title={`Expected result for ${exercise.title}`} testId="preview-expected" />
              </figure>
            )}
            {view === 'onion' && (
              <figure className="stage__frame">
                <figcaption>
                  <label className="onion">
                    <span>Yours</span>
                    <input type="range" min={0} max={100} value={onion} onChange={(e) => setOnion(Number(e.target.value))} aria-label="Blend between your fix and the expected result" data-testid="onion" />
                    <span>Expected</span>
                  </label>
                </figcaption>
                <div className="onion__stack">
                  <PreviewFrame html={exercise.html} css={state.css} width={viewport} height={height} title={`Your fix for ${exercise.title}`} />
                  <div className="onion__top" style={{ opacity: onion / 100 }}>
                    <PreviewFrame html={exercise.html} css={exercise.solutionCss} width={viewport} height={height} title={`Expected result for ${exercise.title}`} />
                  </div>
                </div>
              </figure>
            )}
          </div>
        </section>
      </div>

      <div className="bench__panels">
        <CheckPanel status={status} onCheck={check} goal={exercise.goal} multiViewport={exercise.viewports.length > 1} lintErrors={lintErrors} />
        <HintsPanel
          hints={exercise.hints}
          revealed={state.hintsRevealed}
          usedSolution={state.usedSolution}
          onReveal={() => store.revealHint(exercise.id)}
          onUseSolution={() => store.useSolution(exercise.id)}
        />
      </div>

      {(passedNow || state.solved) && (
        <aside className="lesson" data-testid="lesson">
          <p className="lesson__eyebrow">{passedNow ? 'Repair complete' : 'You fixed this one before'}</p>
          <h3>What was broken</h3>
          <p>{richText(exercise.explanation)}</p>
          {state.usedSolution && <p className="lesson__note">You used the barista's answer this time. Reset and try it from memory for extra credit.</p>}
        </aside>
      )}
    </article>
  );
}
