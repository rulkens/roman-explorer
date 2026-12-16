import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/store/slices/LayersState';
import type { RootState } from '../../@types/store/RootState';

/** The whole slice, for the snapshot saga. */
export function selectLayers({ layers }: RootState): LayersState {
    return layers;
}

export function selectLayersVisible({ layers }: RootState): LayersState['visible'] {
    return layers.visible;
}

export function selectLayerVisible({ layers }: RootState, id: LayerId): boolean {
    return layers.visible[id];
}

export function selectMosaicOpacity({ layers }: RootState): number {
    return layers.mosaicOpacity;
}
