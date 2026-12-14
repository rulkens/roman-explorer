import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/**
 * The fileSetNames the area's measurements may hold: every coadd of its skycells, whichever filters the mix draws
 * now, so a filter toggled off and on keeps its pool.
 */
export function areaCoadds(skycells: Skycell[]): Set<string> {
    return new Set(
        skycells.flatMap(({ filters }) => filters.map(({ fileSetName }) => fileSetName)),
    );
}
