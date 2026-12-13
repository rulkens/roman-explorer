/**
 * Reads byte ranges of a remote file, such as a coadd's ASDF on MAST's S3.
 * `size` is the file's total bytes.
 * `endInclusive` reads as in an HTTP `Range: bytes=start-end` header.
 */
export type RangeReader = {
    size(url: string): Promise<number>;
    read(url: string, start: number, endInclusive: number): Promise<Uint8Array>;
};
