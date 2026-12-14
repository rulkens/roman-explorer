import type { Encoder } from '../../../../@types/mosaic/export/encoding/Encoder';
import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../@types/mosaic/export/StackLayer';
import { ENCODERS } from './encoding.constants';

/** The plan's format's encoder. */
export function encoderFor(plan: ExportPlan, stack: StackLayer[]): Encoder {
    return ENCODERS[plan.format](plan, stack);
}
