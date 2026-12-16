import type { ExportJobState } from '../../mosaic/export/ExportJobState';
import type { ExportRequest } from '../../mosaic/export/ExportRequest';

/**
 * The export slice: what the person asked for, and the one job's progress.
 * One writer each: the request action writes `request`, the job actions write `job`.
 */
export type ExportState = { request: ExportRequest; job: ExportJobState };
