import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Rgb } from '../../@types/color/Rgb';
import type { RgbOverride } from '../../@types/color/RgbOverride';
import { DEFAULT_OPACITY } from './color.constants';

export type ColorState = { override: RgbOverride; opacity: number };

const initialState: ColorState = { override: {}, opacity: DEFAULT_OPACITY };

const colorSlice = createSlice({
    name: 'color',
    initialState,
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
