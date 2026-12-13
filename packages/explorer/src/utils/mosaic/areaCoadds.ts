import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { streamsFloats } from './streamsFloats';

/**
 * The fileSetNames the area's measurements may hold: every coadd of its skycells, whichever filters the mix draws
 * now, so a filter toggled off and on keeps its pool. None while the plan streams no floats: an earlier box's
 * coadds would make a previews-only area's look depend on the visit order.
 */
export function areaCoadds(plan: MosaicPlan, skycells: Skycell[]): Set<string> {
    if (!streamsFloats(plan)) return new Set();
    return new Set(
        skycells.flatMap(({ filters }) => filters.map(({ fileSetName }) => fileSetName)),
    );
}
