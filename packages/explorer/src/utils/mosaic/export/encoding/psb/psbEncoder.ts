import type { Encoder } from '../../../../../@types/mosaic/export/encoding/Encoder';
import type { StageRow } from '../../../../../@types/mosaic/export/encoding/StageRow';
import type { ExportPlan } from '../../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../../@types/mosaic/export/StackLayer';
import { SAMPLE_BYTES, STAGE_NAME } from '../../export.constants';
import { byStage } from '../byStage';
import { bigEndianPlanes } from './bigEndianPlanes';
import { PSB_EXTENSION, PSB_OPAQUE_BYTE } from './psb.constants';
import { psbLayout } from './psbLayout';

/**
 * The layered PSB: one file. A band is swapped to big-endian planes once, then written as copies, each
 * copy a list of plane starts that takes the band's planes in order: a filter's one plane goes to its
 * grey layer's R, G and B; the composite's three go to the hidden layer and to the merged image. Each
 * band also writes its layer's transparency rows, all opaque.
 */
export function psbEncoder(plan: ExportPlan, stack: StackLayer[]): Encoder {
    const name = `${plan.baseName}${PSB_EXTENSION}`;
    const { fixed, planes, opaque, merged, size } = psbLayout(plan, stack);
    // One opaque band, as large as the largest; each band writes the part its size needs.
    const alpha = new Uint8Array(plan.frame.size[0] * plan.tilePx * SAMPLE_BYTES).fill(
        PSB_OPAQUE_BYTE,
    );
    const copies: StageRow<number[][]> = {
        filter: (stage) => planes[byStage(STAGE_NAME, stage)].map((start) => [start]),
        composite: (stage) => [planes[byStage(STAGE_NAME, stage)], merged],
    };
    return {
        files: [{ name, size, fixed }],
        place({ stage, y, block }) {
            const bands = bigEndianPlanes(block);
            const row = y * block.width * SAMPLE_BYTES;
            const layer = byStage(STAGE_NAME, stage);
            return [
                {
                    file: name,
                    offset: opaque[layer] + row,
                    bytes: alpha.subarray(0, bands[0].length),
                },
                ...byStage(copies, stage).flatMap((starts) =>
                    starts.map((start, c) => ({
                        file: name,
                        offset: start + row,
                        bytes: bands[c],
                    })),
                ),
            ];
        },
    };
}
