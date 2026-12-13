/**
 * Recipe step that merges the per-filter colour layers into one image.
 * 'lupton' keeps colour in bright cores; 'add' sums the layers.
 */
export type CombineStep = { kind: 'combine'; mode: 'lupton' | 'add' };
