import type { ExportProgress } from './job/ExportProgress';

/**
 * Where the one export job stands, tagged by `kind`.
 * `opening` runs from the picked target to the opened files and reader, and cannot be cancelled.
 * `running` counts the coadds built, then the tiles read back (ExportProgress); `done` names the picked target and
 * the files written.
 */
export type ExportJobState =
    | { kind: 'idle' }
    | { kind: 'opening' }
    | ({ kind: 'running' } & ExportProgress)
    | { kind: 'done'; target: string; files: string[] }
    | { kind: 'cancelled' }
    | { kind: 'failed'; message: string };
