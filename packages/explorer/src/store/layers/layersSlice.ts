import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/layers/LayersState';
import { LAYERS } from './layers.constants';

const initialState = Object.fromEntries(
    LAYERS.map(({ id, defaultVisible }) => [id, defaultVisible]),
) as LayersState;

const layersSlice = createSlice({
    name: 'layers',
    initialState,
    reducers: {
        layerToggled(state, action: PayloadAction<LayerId>) {
            state[action.payload] = !state[action.payload];
        },
    },
});

export const { layerToggled } = layersSlice.actions;
export default layersSlice.reducer;
