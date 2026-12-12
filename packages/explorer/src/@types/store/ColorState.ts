import type { MixLayer } from '../color/MixLayer';

/** `mix` null: nothing picked yet, so each area shows its default mix. Every MixLayer[] is in wavelength (id) order. */
export type ColorState = { mix: MixLayer[] | null; opacity: number };
