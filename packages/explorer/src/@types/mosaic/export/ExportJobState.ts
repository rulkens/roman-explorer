/**
 * Where the one export job stands, tagged by `kind`.
 * `running` counts tiles read back (`done` of `total`, every stage of every band); `done` names the picked target
 * and the files written.
 */
export type ExportJobState =
    | { kind: 'idle' }
    | { kind: 'running'; done: number; total: number }
    | { kind: 'done'; target: string; files: string[] }
    | { kind: 'cancelled' }
    | { kind: 'failed'; message: string };
