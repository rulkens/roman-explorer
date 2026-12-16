import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ExportPlan } from '../../../@types/mosaic/export/ExportPlan';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import type { RenderStage } from '../../../@types/mosaic/export/RenderStage';
import { EXPORT_TILE_PX } from './export.constants';
import { exportFrame } from './exportFrame';

/** What one export renders: the unskipped filters in mix order, then the composite, over the outline's frame. */
export function planExport(
    request: ExportRequest,
    outline: Vec2[],
    pixelDeg: number,
    mixFilters: FilterId[],
): ExportPlan {
    const { level, format, skipped } = request;
    const frame = exportFrame(outline, pixelDeg, level);
    const [ra, dec] = frame.centre;
    // Rounded before the wrap, so an ra within 0.00005 of 360 names 0.0000, not 360.0000.
    const raName = (Number(ra.toFixed(4)) % 360).toFixed(4);
    const filters = mixFilters
        .filter((filter) => !skipped.includes(filter))
        .map((filter): RenderStage => ({ kind: 'filter', filter }));
    return {
        format,
        level,
        baseName: `roman_${raName}_${dec >= 0 ? '+' : ''}${dec.toFixed(4)}_L${level}`,
        frame,
        stages: [...filters, { kind: 'composite' }],
        tilePx: EXPORT_TILE_PX,
    };
}
