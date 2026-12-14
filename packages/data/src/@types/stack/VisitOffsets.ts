/**
 * MJy/sr to subtract from one visit's pixels. `combos` holds each matched input combination's offset by its
 * `contextKey`; `inputs` each input's, for a combination never matched: the mean over its inputs.
 */
export type VisitOffsets = { combos: ReadonlyMap<string, number>; inputs: readonly number[] };
