import type { ExportDelivery } from './files/ExportDelivery';
import type { ExportProgress } from './job/ExportProgress';

/**
 * Where the one export job stands, tagged by `kind`.
 * `opening` runs from the picked target to the opened files and reader, and cannot be cancelled.
 * `running` counts the coadds built, then the tiles read back (ExportProgress); `finishing` closes the files and,
 * on a download, hands it over; `done` names the target and the files the person gets.
 */
export type ExportJobState =
    | { kind: 'idle' }
    | { kind: 'opening' }
    | ({ kind: 'running' } & ExportProgress)
    | { kind: 'finishing'; delivery: ExportDelivery }
    | { kind: 'done'; target: string; files: string[]; delivery: ExportDelivery }
    | { kind: 'cancelled' }
    | { kind: 'failed'; message: string };
