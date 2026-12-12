/** `done` counts tiles finished, failed ones included; `failed` is the skipped subset of `done`. */
export type MosaicState = {
    status: 'idle' | 'capped' | 'loading' | 'ready';
    done: number;
    total: number;
    failed: number;
};
