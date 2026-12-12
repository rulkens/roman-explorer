import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Rgb } from '../../@types/color/Rgb';
import { COLOR_INITIAL_STATE } from './color.constants';

const colorSlice = createSlice({
    name: 'color',
    initialState: COLOR_INITIAL_STATE,
    reducers: {
        channelChosen(state, action: PayloadAction<{ channel: keyof Rgb; filter: string }>) {
            state.override[action.payload.channel] = action.payload.filter;
        },
        opacityChanged(state, action: PayloadAction<number>) {
            state.opacity = action.payload;
        },
    },
});

export const { channelChosen, opacityChanged } = colorSlice.actions;
export default colorSlice.reducer;
