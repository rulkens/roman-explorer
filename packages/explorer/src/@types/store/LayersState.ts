import type { LayerId } from '../layers/LayerId';

/**
 * Which sky layers show, by layer id.
 * Starts from each layer's `defaultVisible` in LAYERS.
 */
export type LayersState = Record<LayerId, boolean>;
