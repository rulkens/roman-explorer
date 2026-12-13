import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicLayer } from './MosaicLayer';

/**
 * One skycell of a mosaic plan: where it sits and which coadds colour it.
 * `corners` are the skycell's corners, [ra, dec] degrees (ICRS).
 * `layers` has one entry per mix filter the skycell has, in mix order.
 */
export type PlannedTile = { name: string; corners: Vec2[]; layers: MosaicLayer[] };
