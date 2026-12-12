import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** One skycell of a plan: `urls` are its R, G, B previews, `null` where it lacks that channel's filter. */
export type PlannedTile = {
    name: string;
    corners: Vec2[];
    urls: [string | null, string | null, string | null];
};
