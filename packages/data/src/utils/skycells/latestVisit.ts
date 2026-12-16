import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import { longestExposure } from './longestExposure';

/**
 * The later `exposure_start_time` first; a tie falls through to `longestExposure`.
 * Compared as strings: the crawl writes 19- and 27-character ISO forms, both of which sort as
 * strings, and `Date.parse` of the 7-digit fraction is not reliable.
 */
export function latestVisit(a: InventoryRow, b: InventoryRow): number {
    if (a.exposure_start_time !== b.exposure_start_time) {
        return a.exposure_start_time > b.exposure_start_time ? -1 : 1;
    }
    return longestExposure(a, b);
}
