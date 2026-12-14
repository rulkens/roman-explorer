/**
 * One visit's finite pixels at every `stride`-th index that any input made: index (sorted, so two visits'
 * samples on one grid merge in one pass), value (MJy/sr) and input combination. `combos[i]` indexes `keys`
 * (`contextKey`) and `inputs` (`contextInputs`) of the combination that made sample `i`.
 */
export type SkySamples = {
    pixels: Uint32Array;
    values: Float32Array;
    combos: Uint16Array;
    keys: string[];
    inputs: number[][];
};
