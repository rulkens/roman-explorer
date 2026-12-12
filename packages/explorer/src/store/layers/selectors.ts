import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/store/LayersState';
import type { RootState } from '../../@types/store/RootState';

export function selectLayers({ layers }: RootState): LayersState {
    return layers;
}

export function selectLayerVisible({ layers }: RootState, id: LayerId): boolean {
    return layers[id];
}
