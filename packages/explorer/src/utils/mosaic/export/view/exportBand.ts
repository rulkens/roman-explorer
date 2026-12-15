import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import { bandTiles } from '../bandTiles';

/**
 * The band a running export is in and how many it has, as [index, count] from 1, or null.
 * The job's tile `total` must match the plan's: after the selection changed mid-run the plan is another area's.
 */
export function exportBand(done: number, total: number, plan: ExportPlan | null): Vec2 | null {
    if (!plan) return null;
    const { frame, stages, tilePx } = plan;
    const bands = Math.ceil(frame.size[1] / tilePx);
    const perBand = stages.length * bandTiles(frame.size, 0, tilePx).length;
    if (bands * perBand !== total) return null;
    return [Math.min(bands, Math.floor(done / perBand) + 1), bands];
}
