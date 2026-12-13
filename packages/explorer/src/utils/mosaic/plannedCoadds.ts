import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_FLOAT_SKYCELLS } from './mosaic.constants';

/** The fileSetNames a plan draws floats of; a capped or previews-only plan draws none (showPlanSaga's split). */
export function plannedCoadds(plan: MosaicPlan): Set<string> {
    if (plan.status === 'capped' || plan.tiles.length > MAX_FLOAT_SKYCELLS) return new Set();
    return new Set(
        plan.tiles.flatMap(({ layers }) => layers.map(({ coadd }) => coadd.fileSetName)),
    );
}
