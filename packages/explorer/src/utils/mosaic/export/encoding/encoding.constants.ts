import type { Encoder } from '../../../../@types/mosaic/export/encoding/Encoder';
import type { ExportFormat } from '../../../../@types/mosaic/export/ExportFormat';
import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../@types/mosaic/export/StackLayer';
import { psbEncoder } from './psb/psbEncoder';
import { tiffSetEncoder } from './tiff/tiffSetEncoder';

/** Each format's writer. */
export const ENCODERS: Record<ExportFormat, (plan: ExportPlan, stack: StackLayer[]) => Encoder> = {
    tiffSet: tiffSetEncoder,
    psb: psbEncoder,
};

/** The largest file a format can address: classic TIFF's offsets are u32, a PSB's are u64 (no cap in practice). */
export const FILE_SIZE_CAP: Record<ExportFormat, number> = {
    tiffSet: 2 ** 32 - 1,
    psb: Infinity,
};
