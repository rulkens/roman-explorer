/** Where the last save stands on the dev server's disk; localStorage always has it. */
export type DiskStatus = 'unknown' | 'saving' | 'saved' | 'unreachable' | 'failed';
