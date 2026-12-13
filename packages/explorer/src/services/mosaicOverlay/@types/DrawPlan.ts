import type { DrawSource } from './DrawSource';

/**
 * A frame's draws, sorted by the pass that sums them (`planDraws`).
 * `groups` is indexed by `LayerParams.group`: each colour group is summed in its own pass.
 * `luminance` holds the luminance filter's draws, summed into its own target after the groups.
 */
export type DrawPlan = { groups: DrawSource[][]; luminance: DrawSource[] };
