import type { Encoder } from '../../../../../@types/mosaic/export/encoding/Encoder';
import type { StageRow } from '../../../../../@types/mosaic/export/encoding/StageRow';
import type { ExportPlan } from '../../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../../@types/mosaic/export/StackLayer';
import { STAGE_NAME } from '../../export.constants';
import { byStage } from '../byStage';
import { bigEndianPlanes } from './bigEndianPlanes';
import { PSB_EXTENSION, PSB_SAMPLE_BYTES } from './psb.constants';
import { psbLayout } from './psbLayout';

/**
 * The layered PSB: one file. A band is swapped to big-endian planes once, then written as copies, each
 * copy a list of plane starts that takes the band's planes in order: a filter's one plane goes to its
 * grey layer's R, G and B; the composite's three go to the hidden layer and to the merged image.
 */
export function psbEncoder(plan: ExportPlan, stack: StackLayer[]): Encoder {
    const name = `${plan.baseName}${PSB_EXTENSION}`;
    const { fixed, planes, merged, size } = psbLayout(plan, stack);
    const copies: StageRow<number[][]> = {
        filter: (stage) => planes[byStage(STAGE_NAME, stage)].map((start) => [start]),
        composite: (stage) => [planes[byStage(STAGE_NAME, stage)], merged],
    };
    return {
        files: [{ name, size, fixed }],
        place({ stage, y, block }) {
            const bands = bigEndianPlanes(block);
            const row = y * block.width * PSB_SAMPLE_BYTES;
            return byStage(copies, stage).flatMap((starts) =>
                starts.map((start, c) => ({ file: name, offset: start + row, bytes: bands[c] })),
            );
        },
    };
}
