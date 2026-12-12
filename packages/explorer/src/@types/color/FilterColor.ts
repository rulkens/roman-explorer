import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** A selected filter and its colour as RGB weights, 0–1 per channel (the chart draws it; the mosaic mixes with it). */
export type FilterColor = { readonly filter: string; readonly color: Vec3 };
