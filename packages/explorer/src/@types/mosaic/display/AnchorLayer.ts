import type { LayerParams } from '../../overlay/LayerParams';

/**
 * One mixed filter's balance anchors, from its pooled stats alone (no overrides, no gain).
 * The anchor pass draws the sky anchor at `p50` and the white one at `low + spread`, MJy/sr.
 * Both are normalised over `low`..`low + spread`, the filter's measured sky and spread.
 * `sigma` is the pooled level-0 σ, NaN = none; packDisplay puts it over the spread, as it does a layer's.
 */
export type AnchorLayer = {
    group: LayerParams['group'];
    p50: number;
    low: number;
    spread: number;
    sigma: number;
};
