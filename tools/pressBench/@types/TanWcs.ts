import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A gnomonic (TAN) placement of an image on the sky, standard parity (east left when north is up).
 * `refSky` [ra, dec] degrees sits at `refPx`, image px from the top-left corner, y down.
 * `scaleDeg` is degrees per px; `rotationDeg` is AVM's Spatial.Rotation (the image's up is at position angle −rotation).
 */
export type TanWcs = { refSky: Vec2; refPx: Vec2; scaleDeg: number; rotationDeg: number };
