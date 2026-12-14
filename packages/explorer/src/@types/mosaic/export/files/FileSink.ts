/**
 * One open output file, written at random offsets.
 * `close` flushes and releases it.
 */
export type FileSink = {
    writeAt(offset: number, bytes: Uint8Array): Promise<void>;
    close(): Promise<void>;
};
