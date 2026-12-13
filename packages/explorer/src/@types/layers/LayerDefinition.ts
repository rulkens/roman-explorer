import type { LayerId } from './LayerId';

/**
 * One row of the layer registry (`LAYERS`): a sky layer the debug toolbar can switch.
 * `defaultVisible` seeds the layers slice's initial state.
 */
export type LayerDefinition = { id: LayerId; label: string; defaultVisible: boolean };
