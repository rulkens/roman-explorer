/**
 * The one download file a container writes into.
 * `write` puts bytes at a position; `truncate` sets its length.
 */
export type DownloadFile = {
    write(position: number, bytes: Uint8Array): Promise<void>;
    truncate(size: number): Promise<void>;
};
