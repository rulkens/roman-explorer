import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import { LAYERS_INITIAL_STATE } from './layers.constants';

export const layersSlice = createSlice({
    name: 'layers',
    initialState: LAYERS_INITIAL_STATE,
    reducers: {
        layerToggled(state, action: PayloadAction<LayerId>) {
            state.visible[action.payload] = !state.visible[action.payload];
        },
        mosaicOpacityChanged(state, action: PayloadAction<number>) {
            state.mosaicOpacity = action.payload;
        },
    },
});
