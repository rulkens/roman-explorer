import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../../../@types/mosaic/export/ExportRequest';
import { exportProgressText } from './exportProgressText';
import { LEVEL_PREFIX, PART_SEPARATOR } from './exportView.constants';
import { formatBytes } from './formatBytes';

/** The collapsed export row's gist: the progress line while it runs (`building`: see exportProgressText), else the chosen level and the total size. */
export function exportSummary(
    { level }: ExportRequest,
    job: ExportJobState,
    estimate: ExportEstimate | null,
    building: boolean,
): string {
    if (job.kind === 'running') return exportProgressText(job.done, job.total, building);
    if (!estimate) return '';
    return `${LEVEL_PREFIX}${level}${PART_SEPARATOR}${formatBytes(estimate.total)}`;
}
