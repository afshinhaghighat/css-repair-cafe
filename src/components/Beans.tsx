/** Difficulty shown as coffee beans: 1 to 3. */
export function Beans({ level }: { level: 1 | 2 | 3 }) {
  const names = { 1: 'Easy', 2: 'Medium', 3: 'Tricky' } as const;
  return (
    <span className="beans" title={`Difficulty: ${names[level]}`} aria-label={`Difficulty: ${names[level]}`}>
      {[1, 2, 3].map((n) => (
        <svg key={n} viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" className={n <= level ? 'bean bean--on' : 'bean'}>
          <ellipse cx="10" cy="10" rx="6.2" ry="8.4" transform="rotate(28 10 10)" />
          <path d="M7.2 3.6c3.4 3 1.8 9.8 5.6 12.8" fill="none" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      ))}
    </span>
  );
}
