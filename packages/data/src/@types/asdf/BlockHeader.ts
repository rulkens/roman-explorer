export type BlockHeader = {
    headerSize: number;
    flags: number;
    compression: string;
    allocatedSize: number;
    usedSize: number;
    dataSize: number;
};
