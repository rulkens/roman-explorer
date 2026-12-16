import type { ExportDelivery } from './ExportDelivery';
import type { FileSink } from './FileSink';

/**
 * Where an export writes: the folder or file the person picked, or a private copy handed over as a download.
 * `name` is shown on the done line; `open` creates a file of `size` bytes; `finish` closes everything, hands a
 * download over and resolves the names the person gets; `abort` discards every open sink and removes every entry
 * this target created.
 */
export type ExportTarget = {
    name: string;
    delivery: ExportDelivery;
    open(name: string, size: number): Promise<FileSink>;
    finish(): Promise<string[]>;
    abort(): Promise<void>;
};
