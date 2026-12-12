import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import { LAYERS_INITIAL_STATE } from './layers.constants';

const layersSlice = createSlice({
    name: 'layers',
    initialState: LAYERS_INITIAL_STATE,
    reducers: {
        layerToggled(state, action: PayloadAction<LayerId>) {
            state[action.payload] = !state[action.payload];
        },
    },
});

export const { layerToggled } = layersSlice.actions;
export default layersSlice.reducer;
