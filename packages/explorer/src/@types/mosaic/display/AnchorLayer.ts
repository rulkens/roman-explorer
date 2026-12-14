/**
 * One mixed filter's balance anchors, from its pooled stats (no overrides, no gain); `low` also carries the
 * Background trim (applyLook), as its layer's sky does.
 * The anchor pass draws the sky anchor at `p50` and the white one at `low + spread`, MJy/sr.
 * Both are normalised over `low`..`low + spread`, the filter's measured sky and spread.
 * `group` and `luminance` are its layer's: the colour group it sums in and its luminance weight.
 * `sigma` is the pooled level-0 σ, NaN = none; packDisplay puts it over the spread, as it does a layer's.
 */
export type AnchorLayer = {
    group: number;
    luminance: number;
    p50: number;
    low: number;
    spread: number;
    sigma: number;
};
