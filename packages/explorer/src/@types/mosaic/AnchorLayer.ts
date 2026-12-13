import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { LayerParams } from '../overlay/LayerParams';

/**
 * One mixed filter's balance anchors, from its pooled stats alone (no overrides, no gain): the anchor pass draws the
 * sky anchor at `sky` and the white one at `high`, both normalised from `low` to `high`. MJy/sr; `stretchSigma` is
 * the pooled level-0 σ over high − low, NaN = none.
 */
export type AnchorLayer = {
    filter: FilterId;
    group: LayerParams['group'];
    sky: number;
    low: number;
    high: number;
    stretchSigma: number;
};
