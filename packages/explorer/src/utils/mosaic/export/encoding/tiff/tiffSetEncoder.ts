import type { Encoder } from '../../../../../@types/mosaic/export/encoding/Encoder';
import type { TiffLayout } from '../../../../../@types/mosaic/export/encoding/TiffLayout';
import type { ExportPlan } from '../../../../../@types/mosaic/export/ExportPlan';
import type { RenderStage } from '../../../../../@types/mosaic/export/RenderStage';
import type { StackLayer } from '../../../../../@types/mosaic/export/StackLayer';
import { STAGE_CHANNELS } from '../../export.constants';
import { photoshopScript } from './photoshopScript';
import { TIFF_SCRIPT_EXTENSION } from './tiff.constants';
import { tiffFileName } from './tiffFileName';
import { tiffLayout } from './tiffLayout';

/**
 * The TIFF set: one 16-bit TIFF per stage and the stacking script. A band is one write: its block's
 * bytes as they are (the host is little-endian, as the TIFFs are) at its first row's offset.
 */
export function tiffSetEncoder(plan: ExportPlan, stack: StackLayer[]): Encoder {
    const { baseName, frame, stages, tilePx } = plan;
    const layouts: Record<RenderStage['kind'], TiffLayout> = {
        filter: tiffLayout(frame.size, STAGE_CHANNELS.filter, tilePx),
        composite: tiffLayout(frame.size, STAGE_CHANNELS.composite, tilePx),
    };
    const script = new TextEncoder().encode(photoshopScript(plan, stack));
    return {
        files: [
            ...stages.map((stage) => ({
                name: tiffFileName(baseName, stage),
                size: layouts[stage.kind].fileSize,
                fixed: [{ offset: 0, bytes: layouts[stage.kind].header }],
            })),
            {
                name: `${baseName}${TIFF_SCRIPT_EXTENSION}`,
                size: script.length,
                fixed: [{ offset: 0, bytes: script }],
            },
        ],
        place({ stage, y, block: { width, channels, data } }) {
            const row = width * channels * data.BYTES_PER_ELEMENT;
            return [
                {
                    file: tiffFileName(baseName, stage),
                    offset: layouts[stage.kind].dataStart + y * row,
                    bytes: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
                },
            ];
        },
    };
}
