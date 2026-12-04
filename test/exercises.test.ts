import { describe, expect, it } from 'vitest';
import { exercises, findExercise } from '../src/lib/exercises';
import { validateExercise } from '../src/lib/schema';
import { lintCss } from '../src/lib/lint-css';
import type { Exercise } from '../src/lib/types';

describe('bundled exercises', () => {
  it('ships at least two exercises per topic and nine in total', () => {
    for (const category of ['overflow', 'stacking', 'responsive'] as const) {
      expect(exercises.filter((e) => e.category === category).length, category).toBeGreaterThanOrEqual(2);
    }
    expect(exercises.length).toBeGreaterThanOrEqual(9);
  });

  it('includes the clipped popover', () => {
    expect(findExercise('clipped-popover')?.category).toBe('overflow');
  });

  it.each(exercises.map((e) => [e.id, e] as const))('%s is valid', (_id, exercise) => {
    expect(validateExercise(exercise)).toEqual([]);
  });

  it.each(exercises.map((e) => [e.id, e] as const))('%s has lint-clean starter and solution CSS', (_id, exercise) => {
    expect(lintCss(exercise.starterCss)).toEqual([]);
    expect(lintCss(exercise.solutionCss)).toEqual([]);
  });

  it('has unique ids and orders', () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    expect(new Set(exercises.map((e) => e.order)).size).toBe(exercises.length);
  });

  it('is sorted by order', () => {
    const orders = exercises.map((e) => e.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });
});

describe('validateExercise', () => {
  const base = exercises[0];
  const broken = (patch: Partial<Exercise>) => validateExercise({ ...base, ...patch }, base.id);

  it('rejects scripts, inline handlers and external resources in markup', () => {
    expect(broken({ html: '<script>alert(1)</script>' }).join()).toMatch(/must not contain <script>/);
    expect(broken({ html: '<img src="x.png" onerror="alert(1)">' }).join()).toMatch(/inline event handlers/);
    expect(broken({ html: '<img src="https://example.com/a.png">' }).join()).toMatch(/external resources/);
  });

  it('rejects a solution identical to the starter', () => {
    expect(broken({ solutionCss: base.starterCss }).join()).toMatch(/must differ/);
  });

  it('rejects unknown categories, check types and stray viewports', () => {
    expect(broken({ category: 'colors' as Exercise['category'] }).join()).toMatch(/unknown category/);
    expect(broken({ checks: [{ type: 'nope', label: 'x' } as never] }).join()).toMatch(/unknown type/);
    expect(broken({ checks: [{ type: 'noOverflow', label: 'x', viewports: [999] }] }).join()).toMatch(/not listed/);
  });

  it('requires an id that matches its folder', () => {
    expect(validateExercise({ ...base }, 'other-folder').join()).toMatch(/must match its folder/);
  });

  it('requires at least two hints', () => {
    expect(broken({ hints: ['only one'] }).join()).toMatch(/two staged hints/);
  });
});
