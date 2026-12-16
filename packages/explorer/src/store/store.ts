import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import type { SagaContext } from '../@types/store/SagaContext';
import { createBuildProgressSource } from '../services/buildProgressSource/buildProgressSource';
import { createExportFiles } from '../services/exportFiles/createExportFiles';
import { createLevelSource } from '../services/levelSource/levelSource';
import { createProcessingRecipeFiles } from '../services/processingRecipeFiles/processingRecipeFiles';
import { createSkycellCache } from '../services/skycellCache/skycellCache';
import { createTileReader } from '../services/tileReader/createTileReader';
import { EXPORT_SUPPORTED } from './export/export.constants';
import { exportSlice } from './export/exportSlice';
import { levelEdgesArrived } from './mosaic/actions';
import { skycellsSlice } from './skycells/skycellsSlice';
import { selectionSlice } from './selection/selectionSlice';
import { searchSlice } from './search/searchSlice';
import { mosaicSlice } from './mosaic/mosaicSlice';
import { processingRecipeSlice } from './processingRecipe/processingRecipeSlice';
import { skySlice } from './sky/skySlice';
import { layersSlice } from './layers/layersSlice';
import { debugSlice } from './debug/debugSlice';
import { buildsSlice } from './builds/buildsSlice';

/** The skycells fetched so far: outside the store, read by sagas through the saga context, by containers through useSkycellCache and selectAreaSkycells. */
export const skycellCache = createSkycellCache();

const buildProgressSource = import.meta.env.DEV ? createBuildProgressSource() : null;

/** Null where export cannot run. Read by exportSaga through the saga context, by ExportSectionContainer for its deliveries. */
export const exportFiles = EXPORT_SUPPORTED ? createExportFiles() : null;

// The adapter and the overlay join the context later: SkyViewContainer sets them before it dispatches skyReady.
export const sagaMiddleware = createSagaMiddleware<Partial<SagaContext>>({
    context: {
        skycellCache,
        levelSource: import.meta.env.DEV
            ? createLevelSource(fetch, buildProgressSource?.whenSettled)
            : null,
        buildProgressSource,
        processingRecipeFiles: import.meta.env.DEV ? createProcessingRecipeFiles() : null,
        exportFiles,
        openTileReader: EXPORT_SUPPORTED ? createTileReader : null,
    },
});

export const store = configureStore({
    reducer: {
        skycells: skycellsSlice.reducer,
        sky: skySlice.reducer,
        selection: selectionSlice.reducer,
        search: searchSlice.reducer,
        mosaic: mosaicSlice.reducer,
        processingRecipe: processingRecipeSlice.reducer,
        layers: layersSlice.reducer,
        debug: debugSlice.reducer,
        builds: buildsSlice.reducer,
        export: exportSlice.reducer,
    },
    // Edges carry a Float32Array for measureSaga; no reducer stores it, so serializability does not matter.
    middleware: (getDefault) =>
        getDefault({ serializableCheck: { ignoredActions: [levelEdgesArrived.type] } }).concat(
            sagaMiddleware,
        ),
});
