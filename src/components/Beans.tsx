import { Bean } from 'lucide-react';

/** Difficulty shown as coffee beans: 1 to 3. */
export function Beans({ level }: { level: 1 | 2 | 3 }) {
  const names = { 1: 'Easy', 2: 'Medium', 3: 'Tricky' } as const;
  return (
    <span className="beans" title={`Difficulty: ${names[level]}`} aria-label={`Difficulty: ${names[level]}`}>
      {[1, 2, 3].map((n) => (
        <Bean key={n} size={14} strokeWidth={2.2} aria-hidden="true" className={n <= level ? 'bean bean--on' : 'bean'} />
      ))}
    </span>
  );
}
