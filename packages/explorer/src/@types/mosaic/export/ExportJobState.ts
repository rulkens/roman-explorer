/**
 * Where the one export job stands, tagged by `kind`.
 * `opening` runs from the picked target to the opened files and reader, and cannot be cancelled.
 * `running` counts tiles read back (`done` of `total`, every stage of every band, `bands` of them); `done` names the
 * picked target and the files written.
 */
export type ExportJobState =
    | { kind: 'idle' }
    | { kind: 'opening' }
    | { kind: 'running'; done: number; total: number; bands: number }
    | { kind: 'done'; target: string; files: string[] }
    | { kind: 'cancelled' }
    | { kind: 'failed'; message: string };
