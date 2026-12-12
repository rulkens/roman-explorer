import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A view named by a link, degrees: `center` [ra, dec], the field of view across the screen and
 * `rotationDeg`, Aladin's angle from the view's up to north, in (-180, 180].
 */
export type ViewLink = { center: Vec2; fovDeg: number; rotationDeg: number };
