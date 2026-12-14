import type { DrawSource } from './DrawSource';

/**
 * A frame's draws, sorted by the pass that sums them (`planDraws`).
 * `groups` is indexed by `LayerParams.group`: each colour group is summed in its own pass, which also sums its
 * layers' luminance weights into the luminance target.
 */
export type DrawPlan = { groups: DrawSource[][] };
