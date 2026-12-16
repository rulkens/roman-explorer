import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';

/** Bands an export writes: `tilePx` rows each, the last one shorter. */
export function exportBandCount({ frame, tilePx }: ExportPlan): number {
    return Math.ceil(frame.size[1] / tilePx);
}
