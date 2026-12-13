import { createSlice, isAnyOf } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { recipeChosen, recipeStored } from '../recipe/actions';
import { COLOR_INITIAL_STATE } from './color.constants';

export const colorSlice = createSlice({
    name: 'color',
    initialState: COLOR_INITIAL_STATE,
    reducers: {
        mixChanged(state, action: PayloadAction<MixLayer[]>) {
            state.mix = action.payload;
        },
    },
    // A new recipe brings its own colours, and a stored one has the picks baked in: either way they go.
    extraReducers: (builder) =>
        builder.addMatcher(isAnyOf(recipeChosen, recipeStored), (state) => {
            state.mix = state.mix && state.mix.map(({ filter }) => ({ filter }));
        }),
});
