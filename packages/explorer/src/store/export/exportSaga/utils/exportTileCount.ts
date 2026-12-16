import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import { bandTiles } from '../../../../utils/mosaic/export/bandTiles';
import { exportBandCount } from './exportBandCount';

/** Tiles an export reads back: every tile of every band, once per stage. */
export function exportTileCount(plan: ExportPlan): number {
    const { frame, stages, tilePx } = plan;
    const perBand = bandTiles(frame.size, 0, tilePx).length;
    return exportBandCount(plan) * stages.length * perBand;
}
