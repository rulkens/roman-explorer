/**
 * ProcessingRecipe step that matches neighbouring tiles' sky levels, so skycells meet without seams.
 * It has no params: per-tile offsets are measured from the overlap strips, not authored.
 */
export type BackgroundStep = { kind: 'background' };
