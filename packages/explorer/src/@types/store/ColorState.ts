import type { MixLayer } from '../color/MixLayer';

/**
 * The colour slice: the visitor's mix of filters and their picked colours.
 * `mix` null: nothing picked yet, so each area shows its default mix.
 * Every MixLayer[] is in wavelength (id) order.
 */
export type ColorState = { mix: MixLayer[] | null };
