import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** What a person picks for one filter: its automatic hue, out of the mix, or a colour. */
export type MixPick = 'auto' | 'off' | Vec3;
