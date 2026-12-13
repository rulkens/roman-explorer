import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { MAX_FLOAT_SKYCELLS } from './mosaic.constants';

/** Whether a plan streams float levels; above MAX_FLOAT_SKYCELLS tiles it shows previews only. */
export function streamsFloats(plan: MosaicPlan): boolean {
    return plan.status !== 'capped' && plan.tiles.length <= MAX_FLOAT_SKYCELLS;
}
