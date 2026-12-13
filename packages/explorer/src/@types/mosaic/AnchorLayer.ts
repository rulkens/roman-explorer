import type { LayerParams } from '../overlay/LayerParams';

/**
 * One mixed filter's balance anchors, from its pooled stats alone (no overrides, no gain): the anchor pass draws the
 * sky anchor at `p50` and the white one at `low + spread`, both normalised over `low`..`low + spread` (a layer's
 * sky and spread, unlike `p50`). MJy/sr; `sigma` is the pooled level-0 σ, NaN = none (packDisplay puts it over the
 * spread, as it does a layer's).
 */
export type AnchorLayer = {
    group: LayerParams['group'];
    p50: number;
    low: number;
    spread: number;
    sigma: number;
};
