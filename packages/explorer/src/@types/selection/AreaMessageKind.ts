/**
 * Why the area panel shows a sentence instead of controls.
 * 'loading', 'error' and 'tooWide' are the area fetch's status; 'empty' means it found none.
 */
export type AreaMessageKind = 'loading' | 'error' | 'tooWide' | 'empty';
