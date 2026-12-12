import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { MosaicLayer } from './MosaicLayer';

/** One skycell of a plan: a layer per mix filter the skycell has, in mix order. */
export type PlannedTile = { name: string; corners: Vec2[]; layers: MosaicLayer[] };
