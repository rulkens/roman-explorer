import type { LayerId } from './LayerId';

/** One row of the layer registry: a sky layer the debug toolbar can switch. */
export type LayerDefinition = { id: LayerId; label: string; defaultVisible: boolean };
