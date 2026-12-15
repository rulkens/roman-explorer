import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import { bandTiles } from '../../../../utils/mosaic/export/bandTiles';

/** Tiles an export reads back: every tile of every band, once per stage. */
export function exportTileCount({ frame, stages, tilePx }: ExportPlan): number {
    const perBand = bandTiles(frame.size, 0, tilePx).length;
    return Math.ceil(frame.size[1] / tilePx) * stages.length * perBand;
}
