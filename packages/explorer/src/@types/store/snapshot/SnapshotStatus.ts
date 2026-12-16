/**
 * Where the last "Snapshot for Claude" stands: `path` is where the dev server wrote it (relative to the main
 * checkout), `reason` the server's refusal in its words; `unreachable` when no dev server answered.
 */
export type SnapshotStatus =
    | { kind: 'idle' }
    | { kind: 'saving' }
    | { kind: 'saved'; path: string }
    | { kind: 'failed'; reason: string }
    | { kind: 'unreachable' };
