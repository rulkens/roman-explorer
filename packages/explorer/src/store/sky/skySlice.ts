import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { SkyState } from '../../@types/sky/SkyState';

const initialState: SkyState = { ready: false, hovered: null };

const skySlice = createSlice({
    name: 'sky',
    initialState,
    reducers: {
        skyReady(state) {
            state.ready = true;
        },
        hoverChanged(state, action: PayloadAction<string | null>) {
            state.hovered = action.payload;
        },
    },
});

export const { skyReady, hoverChanged } = skySlice.actions;
export default skySlice.reducer;
