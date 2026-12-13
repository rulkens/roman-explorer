import type { DrawSource } from './DrawSource';

/** A frame's draws by colour group (index = `LayerParams.group`): each group is summed in its own pass. */
export type DrawPlan = { groups: DrawSource[][] };
