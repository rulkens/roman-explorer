import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** A filter in the colour mix; `color` is the person's pick (RGB weights 0–1), absent = its automatic hue. */
export type MixLayer = { readonly filter: string; readonly color?: Vec3 };
