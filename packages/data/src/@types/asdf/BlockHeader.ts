/**
 * The fixed header in front of each binary block in an ASDF file.
 * Sizes are in bytes; `compression` names the codec ('lz4' for Roman coadds).
 * `headerSize` counts the header bytes after its own field.
 * `usedSize` is the stored (compressed) bytes; `dataSize` the decoded bytes.
 */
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
