export type BlockHeader = {
    headerSize: number;
    flags: number;
    compression: string;
    allocatedSize: number;
    usedSize: number;
    dataSize: number;
    /** The MD5 of the `usedSize` bytes after the header; null when the writer left it all zeros. */
    checksum: Uint8Array | null;
};
