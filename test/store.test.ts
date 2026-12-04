import { describe, expect, it } from 'vitest';
import { ExerciseStore, STORAGE_PREFIX, type StorageLike } from '../src/lib/store';
import type { Exercise } from '../src/lib/types';

function exercise(id: string, starterCss: string): Exercise {
  return {
    id,
    title: id,
    category: 'overflow',
    difficulty: 1,
    order: 1,
    brief: 'b',
    goal: 'g',
    hints: ['one', 'two', 'three'],
    explanation: 'e',
    viewports: [640],
    checks: [{ type: 'noOverflow', label: 'x' }],
    html: '<p></p>',
    starterCss,
    solutionCss: `${starterCss}\n/* fixed */`,
  };
}

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const A = exercise('a', '.a {\n  overflow: hidden;\n}\n');
const B = exercise('b', '.b { z-index: 1; }');

describe('ExerciseStore', () => {
  it('starts every exercise from its starter source', () => {
    const store = new ExerciseStore([A, B]);
    expect(store.get('a').css).toBe(A.starterCss);
    expect(store.get('b')).toEqual({ css: B.starterCss, hintsRevealed: 0, solved: false, usedSolution: false });
  });

  it('keeps exercises isolated from each other', () => {
    const storage = new MemoryStorage();
    const store = new ExerciseStore([A, B], storage);
    const before = store.get('b');
    store.setCss('a', 'broken {');
    store.revealHint('a');
    store.markSolved('a', true);
    expect(store.get('b')).toBe(before);
    expect([...storage.data.keys()]).toEqual([`${STORAGE_PREFIX}a`]);
  });

  it('reset restores the exact starter source and hides hints, keeping the stamp', () => {
    const storage = new MemoryStorage();
    const store = new ExerciseStore([A, B], storage);
    store.setCss('a', '.a { overflow: visible; }');
    store.revealHint('a');
    store.markSolved('a', true);
    store.reset('a');
    expect(store.get('a').css).toBe(A.starterCss);
    expect(store.get('a').hintsRevealed).toBe(0);
    expect(store.get('a').solved).toBe(true);
    expect(store.isDirty('a')).toBe(false);
  });

  it('removes the saved record once an exercise is back to its fresh state', () => {
    const storage = new MemoryStorage();
    const store = new ExerciseStore([A], storage);
    store.setCss('a', 'x');
    expect(storage.data.size).toBe(1);
    store.reset('a');
    expect(storage.data.size).toBe(0);
  });

  it('reveals hints one at a time and never past the last', () => {
    const store = new ExerciseStore([A]);
    expect(store.revealHint('a')).toBe(1);
    expect(store.revealHint('a')).toBe(2);
    expect(store.revealHint('a')).toBe(3);
    expect(store.revealHint('a')).toBe(3);
  });

  it('pours the solution into the draft', () => {
    const store = new ExerciseStore([A]);
    store.useSolution('a');
    expect(store.get('a')).toMatchObject({ css: A.solutionCss, hintsRevealed: 3, usedSolution: true });
  });

  it('persists drafts and restores them', () => {
    const storage = new MemoryStorage();
    new ExerciseStore([A, B], storage).setCss('b', '.b { isolation: isolate; }');
    const again = new ExerciseStore([A, B], storage);
    expect(again.get('b').css).toBe('.b { isolation: isolate; }');
    expect(again.get('a').css).toBe(A.starterCss);
  });

  it('ignores corrupt or hostile saved data', () => {
    const storage = new MemoryStorage();
    storage.setItem(`${STORAGE_PREFIX}a`, '{not json');
    storage.setItem(`${STORAGE_PREFIX}b`, JSON.stringify({ css: 42, hintsRevealed: 99, solved: 'yes' }));
    const store = new ExerciseStore([A, B], storage);
    expect(store.get('a').css).toBe(A.starterCss);
    expect(store.get('b')).toEqual({ css: B.starterCss, hintsRevealed: 3, solved: false, usedSolution: false });
  });

  it('keeps working when storage throws', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    const store = new ExerciseStore([A], broken);
    store.setCss('a', 'x');
    expect(store.get('a').css).toBe('x');
  });

  it('notifies subscribers and bumps the version on every write', () => {
    const store = new ExerciseStore([A]);
    let calls = 0;
    const off = store.subscribe(() => calls++);
    const v = store.getVersion();
    store.setCss('a', 'x');
    store.setCss('a', 'x'); // no-op
    expect(calls).toBe(1);
    expect(store.getVersion()).toBe(v + 1);
    off();
    store.setCss('a', 'y');
    expect(calls).toBe(1);
  });

  it('counts stamps and clears everything on resetAll', () => {
    const store = new ExerciseStore([A, B]);
    store.markSolved('a', true);
    store.markSolved('b', true);
    expect(store.solvedCount()).toBe(2);
    store.resetAll();
    expect(store.solvedCount()).toBe(0);
  });

  it('snapshots are frozen', () => {
    const store = new ExerciseStore([A]);
    expect(Object.isFrozen(store.get('a'))).toBe(true);
  });
});
