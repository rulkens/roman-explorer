/**
 * Reads byte ranges of a remote file, such as a coadd's ASDF on MAST's S3.
 * `size` is the file's total bytes.
 * `endInclusive` reads as in an HTTP `Range: bytes=start-end` header.
 * `onRead` gets the bytes held so far across all parts, absolute: a retried part restarts its own
 * count at 0, so the total can fall back before it ends at the range length.
 */
export type RangeReader = {
    size(url: string): Promise<number>;
    read(
        url: string,
        start: number,
        endInclusive: number,
        onRead?: (read: number) => void,
    ): Promise<Uint8Array>;
};
