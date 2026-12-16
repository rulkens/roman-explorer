import type { FileSink } from '../../../@types/mosaic/export/files/FileSink';

/**
 * How an export's files sit in the one download: `open` places a file and returns its sink, `finish` writes what
 * can only follow the last byte (a zip's CRCs and directory).
 */
export type DownloadContainer = {
    open(name: string, size: number): Promise<FileSink>;
    finish(): Promise<void>;
};
