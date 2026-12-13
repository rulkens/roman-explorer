import type { DrawSource } from './DrawSource';

/** A frame's draws by colour group (index = `LayerParams.group`): each group is summed in its own pass. `luminance`
 * holds the luminance filter's draws, summed into the luminance target after the groups. */
export type DrawPlan = { groups: DrawSource[][]; luminance: DrawSource[] };
