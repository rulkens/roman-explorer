import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MixLayer } from '../../@types/color/MixLayer';
import { COLOR_INITIAL_STATE } from './color.constants';

export const colorSlice = createSlice({
    name: 'color',
    initialState: COLOR_INITIAL_STATE,
    reducers: {
        mixChanged(state, action: PayloadAction<MixLayer[]>) {
            state.mix = action.payload;
        },
        opacityChanged(state, action: PayloadAction<number>) {
            state.opacity = action.payload;
        },
    },
});
