/**
 * Where the last processing recipe save stands on the dev server's disk.
 * `unknown` until a save; localStorage always has it.
 */
export type DiskStatus = 'unknown' | 'saving' | 'saved' | 'unreachable' | 'failed';
