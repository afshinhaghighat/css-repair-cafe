import { CATEGORY_LABELS, type Category, type Exercise } from '../lib/types';
import type { ExerciseStore } from '../lib/store';
import { Beans } from './Beans';

interface Props {
  exercises: readonly Exercise[];
  store: ExerciseStore;
  selectedId: string;
  onSelect: (id: string) => void;
}

const ORDER: Category[] = ['overflow', 'stacking', 'responsive'];

export function TicketList({ exercises, store, selectedId, onSelect }: Props) {
  return (
    <nav className="tickets" aria-label="Repair tickets">
      {ORDER.map((category) => {
        const items = exercises.filter((e) => e.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category} className="tickets__group">
            <h3 className="tickets__heading">{CATEGORY_LABELS[category]}</h3>
            <ul>
              {items.map((exercise) => {
                const state = store.get(exercise.id);
                const status = state.solved ? 'solved' : store.isDirty(exercise.id) ? 'started' : 'new';
                const number = String(exercises.indexOf(exercise) + 1).padStart(2, '0');
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      className="ticket"
                      data-status={status}
                      aria-current={exercise.id === selectedId ? 'true' : undefined}
                      data-testid={`ticket-${exercise.id}`}
                      onClick={() => onSelect(exercise.id)}
                    >
                      <span className="ticket__no">No. {number}</span>
                      <span className="ticket__title">{exercise.title}</span>
                      <span className="ticket__meta">
                        <Beans level={exercise.difficulty} />
                        <span className="ticket__status">{status === 'solved' ? 'Fixed' : status === 'started' ? 'In repair' : 'New'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}
