import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { exercises, findExercise } from '../lib/exercises';
import { browserStorage, ExerciseStore } from '../lib/store';
import { LoyaltyCard } from './LoyaltyCard';
import { TicketList } from './TicketList';
import { Workbench } from './Workbench';

const HASH_PREFIX = '#ticket/';

function idFromHash(): string | undefined {
  if (typeof location === 'undefined' || !location.hash.startsWith(HASH_PREFIX)) return undefined;
  return findExercise(decodeURIComponent(location.hash.slice(HASH_PREFIX.length)))?.id;
}

export default function CafeApp() {
  const store = useMemo(() => new ExerciseStore(exercises, browserStorage()), []);
  useSyncExternalStore(
    useCallback((fn) => store.subscribe(fn), [store]),
    () => store.getVersion(),
    () => store.getVersion(),
  );
  const [selectedId, setSelectedId] = useState(() => idFromHash() ?? exercises[0].id);
  const [celebrate, setCelebrate] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => {
      const id = idFromHash();
      if (id) setSelectedId(id);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!celebrate) return;
    const timer = window.setTimeout(() => setCelebrate(null), 3200);
    return () => window.clearTimeout(timer);
  }, [celebrate]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    history.replaceState(null, '', `${HASH_PREFIX}${id}`);
    // Bring the new ticket into view when it's off screen (on phones it sits below the list).
    requestAnimationFrame(() => {
      const bench = document.querySelector('[data-testid="workbench"]');
      const top = bench?.getBoundingClientRect().top ?? 0;
      if (bench && (top < 0 || top > window.innerHeight * 0.6)) bench.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const exercise = findExercise(selectedId) ?? exercises[0];
  const index = exercises.indexOf(exercise);
  const next = exercises.slice(index + 1).find((e) => !store.get(e.id).solved) ?? exercises.find((e) => !store.get(e.id).solved && e.id !== exercise.id);

  return (
    <div className="cafe" data-testid="cafe-app">
      <aside className="cafe__side">
        <TicketList exercises={exercises} store={store} selectedId={exercise.id} onSelect={select} />
        <LoyaltyCard
          exercises={exercises}
          store={store}
          onSelect={select}
          onClear={() => {
            if (window.confirm('Clear every draft, hint and stamp?')) store.resetAll();
          }}
        />
      </aside>
      <div className="cafe__main">
        <Workbench key={exercise.id} exercise={exercise} number={index + 1} store={store} onSolved={setCelebrate} />
        <nav className="cafe__pager" aria-label="Exercise navigation">
          <button type="button" className="button button--ghost" disabled={index === 0} onClick={() => select(exercises[index - 1].id)}>
            ← Previous ticket
          </button>
          {next && (
            <button type="button" className="button button--ghost" onClick={() => select(next.id)} data-testid="next-ticket">
              Next open ticket: {next.title} →
            </button>
          )}
        </nav>
      </div>
      {celebrate && (
        <div className="toast" role="status" data-testid="toast">
          <span className="toast__stamp" aria-hidden="true">
            ☕
          </span>
          <span>
            <strong>Stamp earned!</strong> {findExercise(celebrate)?.title} is fixed. {store.solvedCount()} of {exercises.length} on your card.
          </span>
        </div>
      )}
    </div>
  );
}
