import type { Exercise, ExerciseMeta } from './types';

/**
 * Exercises live in `/exercises/<id>/` as four files:
 * `exercise.json`, `index.html`, `starter.css` and `solution.css`.
 * Vite inlines them at build time, so the demo stays fully static.
 */
const metas = import.meta.glob<ExerciseMeta>('/exercises/*/exercise.json', { eager: true, import: 'default' });
const files = import.meta.glob<string>('/exercises/*/*.{html,css}', { eager: true, query: '?raw', import: 'default' });

function file(folder: string, name: string): string {
  const source = files[`/exercises/${folder}/${name}`];
  if (source === undefined) throw new Error(`Exercise "${folder}" is missing ${name}`);
  return source;
}

export function folderOf(path: string): string {
  return path.split('/').at(-2) ?? '';
}

export const exercises: Exercise[] = Object.entries(metas)
  .map(([path, meta]) => {
    const folder = folderOf(path);
    return {
      ...meta,
      html: file(folder, 'index.html'),
      starterCss: file(folder, 'starter.css'),
      solutionCss: file(folder, 'solution.css'),
    };
  })
  .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

export function findExercise(id: string | null | undefined): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}
