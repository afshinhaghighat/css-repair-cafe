import type { Exercise } from './types';

/** Learner progress for one exercise. Each exercise owns its own record. */
export interface ExerciseState {
  css: string;
  hintsRevealed: number;
  /** Set once every check passed. It sticks, like a stamp on a loyalty card. */
  solved: boolean;
  usedSolution: boolean;
}

/** The subset of `Storage` the store needs, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_PREFIX = 'css-repair-cafe:v1:';

type Listener = () => void;

/**
 * Keeps every exercise's draft, hints and progress in a separate record,
 * keyed by exercise id. Writing to one exercise never touches another,
 * and `reset` restores the exact starter source byte for byte.
 */
export class ExerciseStore {
  private readonly byId = new Map<string, Exercise>();
  private readonly states = new Map<string, ExerciseState>();
  private readonly listeners = new Set<Listener>();
  private version = 0;

  constructor(
    exercises: readonly Exercise[],
    private readonly storage: StorageLike | null = null,
  ) {
    for (const exercise of exercises) {
      this.byId.set(exercise.id, exercise);
      this.states.set(exercise.id, this.load(exercise));
    }
  }

  /** Returns a frozen snapshot, safe to hand to React. */
  get(id: string): Readonly<ExerciseState> {
    const state = this.states.get(id);
    if (!state) throw new Error(`Unknown exercise "${id}"`);
    return state;
  }

  starter(id: string): string {
    return this.exercise(id).starterCss;
  }

  setCss(id: string, css: string): void {
    const state = this.get(id);
    if (state.css === css) return;
    this.write(id, { ...state, css });
  }

  revealHint(id: string): number {
    const state = this.get(id);
    const total = this.exercise(id).hints.length;
    const hintsRevealed = Math.min(total, state.hintsRevealed + 1);
    this.write(id, { ...state, hintsRevealed });
    return hintsRevealed;
  }

  useSolution(id: string): void {
    const exercise = this.exercise(id);
    const state = this.get(id);
    this.write(id, { ...state, css: exercise.solutionCss, hintsRevealed: exercise.hints.length, usedSolution: true });
  }

  markSolved(id: string, solved: boolean): void {
    const state = this.get(id);
    if (state.solved === solved) return;
    this.write(id, { ...state, solved });
  }

  /**
   * Back to the exact starter source, with hints hidden again.
   * A stamp you earned stays on your loyalty card.
   */
  reset(id: string): void {
    const solved = this.get(id).solved;
    this.write(id, { ...this.fresh(this.exercise(id)), solved });
  }

  /** Wipes every draft, hint and stamp. */
  resetAll(): void {
    for (const exercise of this.byId.values()) this.write(exercise.id, this.fresh(exercise));
  }

  isDirty(id: string): boolean {
    return this.get(id).css !== this.starter(id);
  }

  solvedCount(): number {
    let n = 0;
    for (const state of this.states.values()) if (state.solved) n++;
    return n;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Changes on every write; handy as a `useSyncExternalStore` snapshot. */
  getVersion(): number {
    return this.version;
  }

  private exercise(id: string): Exercise {
    const exercise = this.byId.get(id);
    if (!exercise) throw new Error(`Unknown exercise "${id}"`);
    return exercise;
  }

  private fresh(exercise: Exercise): ExerciseState {
    return Object.freeze({ css: exercise.starterCss, hintsRevealed: 0, solved: false, usedSolution: false });
  }

  private load(exercise: Exercise): ExerciseState {
    const fresh = this.fresh(exercise);
    const raw = safe(() => this.storage?.getItem(STORAGE_PREFIX + exercise.id) ?? null, null);
    if (!raw) return fresh;
    try {
      const data = JSON.parse(raw) as Partial<ExerciseState>;
      return Object.freeze({
        css: typeof data.css === 'string' ? data.css : fresh.css,
        hintsRevealed: clamp(Number(data.hintsRevealed) || 0, 0, exercise.hints.length),
        solved: data.solved === true,
        usedSolution: data.usedSolution === true,
      });
    } catch {
      return fresh;
    }
  }

  private write(id: string, next: ExerciseState): void {
    const frozen = Object.freeze({ ...next });
    this.states.set(id, frozen);
    const key = STORAGE_PREFIX + id;
    const isFresh = frozen.css === this.starter(id) && frozen.hintsRevealed === 0 && !frozen.solved && !frozen.usedSolution;
    safe(() => (isFresh ? this.storage?.removeItem(key) : this.storage?.setItem(key, JSON.stringify(frozen))), undefined);
    this.version++;
    for (const listener of this.listeners) listener();
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

/** localStorage when it's available and working, otherwise in-memory only. */
export function browserStorage(): StorageLike | null {
  try {
    const storage = globalThis.localStorage;
    const probe = `${STORAGE_PREFIX}probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}
