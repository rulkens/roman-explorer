/** Byte ranges of a remote file; `endInclusive` reads as in an HTTP `Range: bytes=start-end` header. */
export type RangeReader = {
    size(url: string): Promise<number>;
    read(url: string, start: number, endInclusive: number): Promise<Uint8Array>;
};
