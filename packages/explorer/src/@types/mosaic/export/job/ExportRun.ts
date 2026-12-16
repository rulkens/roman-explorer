import type { ExportTarget } from '../files/ExportTarget';
import type { FileSink } from '../files/FileSink';
import type { TileReader } from '../TileReader';

/**
 * What one export has opened, so its `finally` can release it: every fetch runs on `controller`; `target` and
 * `reader` are null until picked and opened. `sinks` is keyed by file name. `resident` holds the chunkIds uploaded
 * to the reader, least recently used first. `done` counts tiles read back; `finished` is set once every sink closed,
 * and only then is the target kept.
 */
export type ExportRun = {
    controller: AbortController;
    target: ExportTarget | null;
    reader: TileReader | null;
    sinks: Record<string, FileSink>;
    resident: string[];
    done: number;
    finished: boolean;
};
