import type { Check, Exercise } from './types';

const CATEGORIES = new Set(['overflow', 'stacking', 'responsive']);
const CHECK_TYPES = new Set(['visible', 'contained', 'noOverflow', 'columns', 'aspectRatio', 'sticks']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates one exercise and returns a list of human readable problems.
 * An empty list means the exercise is ready to serve.
 */
export function validateExercise(exercise: Exercise, folder = exercise.id): string[] {
  const errors: string[] = [];
  const at = (msg: string) => errors.push(`${folder}: ${msg}`);

  if (!SLUG.test(exercise.id ?? '')) at('id must be a kebab-case slug');
  if (exercise.id !== folder) at(`id "${exercise.id}" must match its folder name`);
  if (!exercise.title?.trim()) at('title is required');
  if (!CATEGORIES.has(exercise.category)) at(`unknown category "${exercise.category}"`);
  if (![1, 2, 3].includes(exercise.difficulty)) at('difficulty must be 1, 2 or 3');
  if (!Number.isFinite(exercise.order)) at('order must be a number');
  if (!exercise.brief?.trim()) at('brief is required');
  if (!exercise.goal?.trim()) at('goal is required');
  if (!exercise.explanation?.trim()) at('explanation is required');

  if (!Array.isArray(exercise.hints) || exercise.hints.length < 2) {
    at('needs at least two staged hints');
  } else if (exercise.hints.some((h) => typeof h !== 'string' || !h.trim())) {
    at('hints must be non-empty strings');
  }

  if (!Array.isArray(exercise.viewports) || exercise.viewports.length === 0) {
    at('viewports needs at least one width');
  } else if (exercise.viewports.some((w) => !Number.isInteger(w) || w < 240 || w > 1600)) {
    at('viewport widths must be whole numbers between 240 and 1600');
  }
  if (exercise.height !== undefined && (!Number.isInteger(exercise.height) || exercise.height < 200)) {
    at('height must be a whole number of at least 200');
  }

  if (!Array.isArray(exercise.checks) || exercise.checks.length === 0) {
    at('needs at least one check');
  } else {
    exercise.checks.forEach((check, i) => validateCheck(check, exercise.viewports ?? []).forEach((m) => at(`checks[${i}] ${m}`)));
  }

  if (!exercise.html?.trim()) at('index.html is empty');
  if (/<script\b/i.test(exercise.html ?? '')) at('index.html must not contain <script> (the sandbox blocks it)');
  if (/\son[a-z]+\s*=/i.test(exercise.html ?? '')) at('index.html must not use inline event handlers');
  if (/\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//i.test(exercise.html ?? '')) {
    at('index.html must not load external resources (use data: URIs)');
  }
  if (!exercise.starterCss?.trim()) at('starter.css is empty');
  if (!exercise.solutionCss?.trim()) at('solution.css is empty');
  if (exercise.starterCss === exercise.solutionCss) at('solution.css must differ from starter.css');

  return errors;
}

function validateCheck(check: Check, viewports: number[]): string[] {
  const errors: string[] = [];
  if (!check || !CHECK_TYPES.has(check.type)) return [`has unknown type "${(check as Check)?.type}"`];
  if (!check.label?.trim()) errors.push('needs a label');
  if ('selector' in check && check.selector !== undefined && !check.selector.trim()) errors.push('has an empty selector');
  if (check.type !== 'noOverflow' && !check.selector) errors.push('needs a selector');
  if (check.viewports?.some((w) => !viewports.includes(w))) {
    errors.push('uses a viewport that is not listed in the exercise viewports');
  }
  if (check.type === 'columns' && check.min === undefined && check.max === undefined) {
    errors.push('needs min and/or max');
  }
  if (check.type === 'aspectRatio' && !(check.ratio > 0)) errors.push('needs a positive ratio');
  if (check.type === 'sticks' && (!Number.isFinite(check.scrollY) || !Number.isFinite(check.top))) {
    errors.push('needs numeric scrollY and top');
  }
  return errors;
}
