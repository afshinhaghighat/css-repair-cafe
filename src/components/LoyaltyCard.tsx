import type { Exercise } from '../lib/types';
import type { ExerciseStore } from '../lib/store';

interface Props {
  exercises: readonly Exercise[];
  store: ExerciseStore;
  onSelect?: (id: string) => void;
  onClear?: () => void;
  compact?: boolean;
}

/** One stamp per fixed exercise, like a café loyalty card. */
export function LoyaltyCard({ exercises, store, onSelect, onClear, compact = false }: Props) {
  const solved = store.solvedCount();
  const total = exercises.length;
  return (
    <div className={`loyalty ${compact ? 'loyalty--compact' : ''}`} data-testid={compact ? undefined : 'loyalty-card'}>
      <div className="loyalty__head">
        <div>
          <p className="loyalty__eyebrow">Loyalty card</p>
          <p className="loyalty__count">
            <strong data-testid={compact ? undefined : 'solved-count'}>{solved}</strong> of {total} repairs
          </p>
        </div>
        {onClear && solved > 0 && (
          <button type="button" className="link-button" onClick={onClear}>
            Start a fresh card
          </button>
        )}
      </div>
      <ol className="loyalty__stamps">
        {exercises.map((exercise, i) => {
          const done = store.get(exercise.id).solved;
          return (
            <li key={exercise.id}>
              <button
                type="button"
                className="stamp"
                data-done={done || undefined}
                title={`${exercise.title}${done ? ' (fixed)' : ''}`}
                aria-label={`${exercise.title}${done ? ', fixed' : ', not fixed yet'}`}
                onClick={() => onSelect?.(exercise.id)}
                tabIndex={onSelect ? 0 : -1}
              >
                {done ? (
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <path d="M8 12h14v6.5a6.5 6.5 0 0 1-6.5 6.5h-1A6.5 6.5 0 0 1 8 18.5z" />
                    <path d="M22 14h1.5a3 3 0 0 1 0 6H22" />
                    <path d="M5 28h22" />
                    <path d="M12.5 4.5c-1 2 1 3 0 5M17.5 4.5c-1 2 1 3 0 5" />
                  </svg>
                ) : (
                  <span>{i + 1}</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {!compact && (
        <p className="loyalty__note">
          {solved === total ? 'Every layout fixed. The next coffee is on the house.' : 'Fix a layout and pass its checks to earn a stamp.'}
        </p>
      )}
    </div>
  );
}
