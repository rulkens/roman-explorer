import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A selected filter paired with the colour it is shown in.
 * `color` is RGB weights, 0–1 per channel.
 * The filter chart draws it; the mosaic mixes with it.
 */
export type FilterColor = { readonly filter: string; readonly color: Vec3 };
