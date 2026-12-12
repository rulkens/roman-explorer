import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { CoaddRef } from './CoaddRef';

/** One skycell of a plan: `channels` are its R, G, B coadds, `null` where it lacks that channel's filter. */
export type PlannedTile = {
    name: string;
    corners: Vec2[];
    channels: [CoaddRef | null, CoaddRef | null, CoaddRef | null];
};
