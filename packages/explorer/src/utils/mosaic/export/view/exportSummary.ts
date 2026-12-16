import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../../../@types/mosaic/export/ExportRequest';
import { exportProgressText } from './exportProgressText';
import { FINISHING_TEXT, LEVEL_PREFIX, PART_SEPARATOR } from './exportView.constants';
import { formatBytes } from './formatBytes';

/** The collapsed export row's gist: the progress line while it runs or finishes, else the chosen level and the total size. */
export function exportSummary(
    { level }: ExportRequest,
    job: ExportJobState,
    estimate: ExportEstimate | null,
): string {
    if (job.kind === 'running') return exportProgressText(job);
    if (job.kind === 'finishing') return FINISHING_TEXT[job.delivery];
    if (!estimate) return '';
    return `${LEVEL_PREFIX}${level}${PART_SEPARATOR}${formatBytes(estimate.total)}`;
}
