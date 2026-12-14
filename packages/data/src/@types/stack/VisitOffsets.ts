/**
 * MJy/sr to subtract from one visit's pixels. `combos` holds each matched input combination's offset by its
 * `contextKey`; `inputs` each input's, for a combination never matched: the mean over its inputs. `mean` is
 * the visit's sample-weighted mean offset (0 when nothing matched), for an input never sampled and a pixel
 * of no input.
 */
export type VisitOffsets = {
    combos: ReadonlyMap<string, number>;
    inputs: readonly number[];
    mean: number;
};
