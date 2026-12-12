import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';

/** The fileSetNames a plan draws; a capped plan draws none. */
export function plannedCoadds(plan: MosaicPlan): Set<string> {
    if (plan.status === 'capped') return new Set();
    return new Set(
        plan.tiles.flatMap(({ layers }) => layers.map(({ coadd }) => coadd.fileSetName)),
    );
}
