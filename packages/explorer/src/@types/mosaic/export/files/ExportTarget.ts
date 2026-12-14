import type { FileSink } from './FileSink';

/**
 * Where an export writes: the folder or file the person picked.
 * `name` is shown on the done line; `open` creates and preallocates (truncates) a file;
 * `abort` aborts every open sink and removes every entry this target created.
 */
export type ExportTarget = {
    name: string;
    open(name: string, size: number): Promise<FileSink>;
    abort(): Promise<void>;
};
