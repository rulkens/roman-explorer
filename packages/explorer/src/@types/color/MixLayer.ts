import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One filter in the colour mix.
 * `color` is the person's pick as RGB weights 0–1; absent means the filter's automatic hue.
 */
export type MixLayer = { readonly filter: string; readonly color?: Vec3 };
