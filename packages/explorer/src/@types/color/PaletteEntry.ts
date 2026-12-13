import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A named colour a person can pick for a filter.
 * `color` is RGB weights, 0–1 per channel.
 */
export type PaletteEntry = { readonly label: string; readonly color: Vec3 };
