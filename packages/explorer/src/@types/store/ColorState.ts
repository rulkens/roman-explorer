import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';

/** `mix` null: nothing picked yet, so each area shows its default mix. Every MixLayer[] is in wavelength (id) order. */
export type ColorState = { mix: MixLayer[] | null };
