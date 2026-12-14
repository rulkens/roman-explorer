import type { FilePlan } from '../../../../@types/mosaic/export/encoding/FilePlan';
import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import type { ExportProblem } from '../../../../@types/mosaic/export/ExportProblem';
import { EXPORT_MAX_EDGE_PX } from '../export.constants';
import { FILE_SIZE_CAP } from './encoding.constants';

/** Why the export cannot start, or null. The frame is checked first: its files are only meaningful within the edge limit. */
export function exportProblem(plan: ExportPlan, files: FilePlan[]): ExportProblem | null {
    if (Math.max(...plan.frame.size) > EXPORT_MAX_EDGE_PX) return 'frameTooLarge';
    if (files.some(({ size }) => size > FILE_SIZE_CAP[plan.format])) return 'fileTooLarge';
    return null;
}
