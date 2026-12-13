import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/** The coadds a plan's tiles draw, once each (by fileSetName), in tile order; none for a capped plan. */
export function planCoadds(plan: MosaicPlan): CoaddRef[] {
    if (plan.status === 'capped') return [];
    const byName = new Map<string, CoaddRef>();
    for (const { layers } of plan.tiles)
        for (const { coadd } of layers)
            if (!byName.has(coadd.fileSetName)) byName.set(coadd.fileSetName, coadd);
    return [...byName.values()];
}
