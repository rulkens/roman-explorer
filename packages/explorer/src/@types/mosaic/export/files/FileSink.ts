/**
 * One output file, written at random offsets.
 * Its target closes it (`ExportTarget.finish`).
 */
export type FileSink = {
    writeAt(offset: number, bytes: Uint8Array): Promise<void>;
};
