import type { LayerId } from '../../layers/LayerId';

/**
 * What the sky shows over and under the mosaic: which sky layers are on, by layer id (each starts at its
 * `defaultVisible` in LAYERS), and how opaque the mosaic sits over them (0–1). Both are the viewer's, never a recipe's.
 */
export type LayersState = { visible: Record<LayerId, boolean>; mosaicOpacity: number };
