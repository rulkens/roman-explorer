import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportJobState } from '../../../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../../../@types/mosaic/export/ExportRequest';
import { exportPercent } from './exportPercent';
import { LEVEL_PREFIX, PART_SEPARATOR, PERCENT_SUFFIX } from './exportView.constants';
import { formatBytes } from './formatBytes';

/** The collapsed export row's gist: the progress while it runs, else the chosen level and the total size. */
export function exportSummary(
    { level }: ExportRequest,
    job: ExportJobState,
    estimate: ExportEstimate | null,
): string {
    if (job.kind === 'running') return `${exportPercent(job.done, job.total)}${PERCENT_SUFFIX}`;
    if (!estimate) return '';
    return `${LEVEL_PREFIX}${level}${PART_SEPARATOR}${formatBytes(estimate.total)}`;
}
