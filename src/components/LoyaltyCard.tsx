import type { Exercise } from '../lib/types';
import type { ExerciseStore } from '../lib/store';
import { Coffee } from 'lucide-react';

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
                  <Coffee aria-hidden="true" />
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
