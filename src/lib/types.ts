/** Layout topics an exercise can belong to. */
export type Category = 'overflow' | 'stacking' | 'responsive';

/** Every check runs inside the sandboxed preview, against real layout. */
export type Check =
  | VisibleCheck
  | ContainedCheck
  | NoOverflowCheck
  | ColumnsCheck
  | AspectRatioCheck
  | SticksCheck;

interface BaseCheck {
  /** Sentence shown to the learner, e.g. "The whole popover can be seen". */
  label: string;
  /** Only run at these viewport widths. Defaults to every width in `exercise.viewports`. */
  viewports?: number[];
}

/** Hit-tests sample points of the element: nothing may cover or clip them. */
export interface VisibleCheck extends BaseCheck {
  type: 'visible';
  selector: string;
  /** `all` (default): every sample point must hit the element. `any`: at least one. */
  sample?: 'all' | 'any';
}

/** The element's box must sit inside another element's box. */
export interface ContainedCheck extends BaseCheck {
  type: 'contained';
  selector: string;
  /** Container selector. Defaults to the element's parent. */
  within?: string;
}

/** The element (default: the page) must not scroll horizontally. */
export interface NoOverflowCheck extends BaseCheck {
  type: 'noOverflow';
  selector?: string;
}

/** Counts distinct column positions of the matched elements. */
export interface ColumnsCheck extends BaseCheck {
  type: 'columns';
  selector: string;
  min?: number;
  max?: number;
}

/** Rendered width / height must match `ratio` within `tolerance` (default 0.02). */
export interface AspectRatioCheck extends BaseCheck {
  type: 'aspectRatio';
  selector: string;
  ratio: number;
  tolerance?: number;
}

/** Scrolls the page by `scrollY` and expects the element's top edge at `top` px. */
export interface SticksCheck extends BaseCheck {
  type: 'sticks';
  selector: string;
  scrollY: number;
  top: number;
}

/** The metadata stored in `exercises/<id>/exercise.json`. */
export interface ExerciseMeta {
  id: string;
  title: string;
  category: Category;
  difficulty: 1 | 2 | 3;
  order: number;
  /** One or two sentences: what the customer is complaining about. */
  brief: string;
  /** What "fixed" looks like, in plain words. */
  goal: string;
  /** Staged hints, from a gentle nudge to the answer. */
  hints: string[];
  /** Shown once solved: the underlying rule worth remembering. */
  explanation: string;
  /** Viewport widths (px) the checks run at. The first one is the default preview width. */
  viewports: number[];
  /** Preview height in px. Defaults to 440. */
  height?: number;
  checks: Check[];
}

/** A complete exercise: metadata plus the three source files. */
export interface Exercise extends ExerciseMeta {
  html: string;
  starterCss: string;
  solutionCss: string;
}

export interface CheckResult {
  label: string;
  viewport: number;
  pass: boolean;
  detail: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  overflow: 'Overflow & clipping',
  stacking: 'Stacking & z-index',
  responsive: 'Responsive layout',
};

export const DEFAULT_HEIGHT = 440;
