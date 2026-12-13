import type { MixLayer } from '../color/MixLayer';

/**
 * The person's colour choices: the filter mix, and how opaque the mosaic sits on the sky.
 * `mix` null: nothing picked yet, so each area shows its default mix.
 * Every MixLayer[] is in wavelength (id) order.
 * `opacity` is 0–1.
 */
export type ColorState = { mix: MixLayer[] | null; opacity: number };
