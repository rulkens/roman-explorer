import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * What a person picks for one filter in the colour menu.
 * 'auto' is its automatic hue, 'off' takes it out of the mix, a Vec3 is a colour (RGB weights 0–1).
 */
export type MixPick = 'auto' | 'off' | Vec3;
