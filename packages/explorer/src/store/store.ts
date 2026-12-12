import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import type { SagaContext } from '../@types/store/SagaContext';
import { createRecipeFiles } from '../services/recipeFiles/recipeFiles';
import { createSkycellCache } from '../services/skycellCache/skycellCache';
import { skycellsSlice } from './skycells/skycellsSlice';
import { selectionSlice } from './selection/selectionSlice';
import { searchSlice } from './search/searchSlice';
import { colorSlice } from './color/colorSlice';
import { mosaicSlice } from './mosaic/mosaicSlice';
import { recipeSlice } from './recipe/recipeSlice';
import { skySlice } from './sky/skySlice';
import { layersSlice } from './layers/layersSlice';
import { debugSlice } from './debug/debugSlice';

/** The skycells fetched so far: outside the store, read by sagas through the saga context and by containers through useSkycellCache. */
export const skycellCache = createSkycellCache();

// The adapter joins the context later: SkyViewContainer sets it before it dispatches skyReady.
export const sagaMiddleware = createSagaMiddleware<Partial<SagaContext>>({
    context: { skycellCache, recipeFiles: import.meta.env.DEV ? createRecipeFiles() : null },
});

export const store = configureStore({
    reducer: {
        skycells: skycellsSlice.reducer,
        sky: skySlice.reducer,
        selection: selectionSlice.reducer,
        search: searchSlice.reducer,
        color: colorSlice.reducer,
        mosaic: mosaicSlice.reducer,
        recipe: recipeSlice.reducer,
        layers: layersSlice.reducer,
        debug: debugSlice.reducer,
    },
    middleware: (getDefault) => getDefault().concat(sagaMiddleware),
});
