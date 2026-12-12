import type { Rgb } from './Rgb';

/** The channels the user picked by hand; the rest follow the area's default (see `resolveRgb`). */
export type RgbOverride = Partial<Rgb>;
