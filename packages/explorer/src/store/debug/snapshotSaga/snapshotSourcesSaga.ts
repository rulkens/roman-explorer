import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { ExportEstimate } from '../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import type { Selection } from '../../../@types/selection/Selection';
import type { LayersState } from '../../../@types/store/slices/LayersState';
import type { MosaicState } from '../../../@types/store/slices/MosaicState';
import type { SnapshotSources } from '../../../@types/store/snapshot/SnapshotSources';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectExportEstimate } from '../../@global/selectors/selectExportEstimate';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { selectExportRequest } from '../../export/selectors';
import { selectLayers } from '../../layers/selectors';
import { currentMixSaga } from '../../mosaic/mosaicSaga/currentMixSaga';
import { currentSkycellsSaga } from '../../mosaic/mosaicSaga/currentSkycellsSaga';
import { selectMosaic } from '../../mosaic/selectors/selectMosaic';
import { selectCurrentProcessingRecipe } from '../../processingRecipe/selectors/selectCurrentProcessingRecipe';
import { selectIsModified } from '../../processingRecipe/selectors/selectIsModified';
import { selectSaved } from '../../processingRecipe/selectors/selectSaved';
import { selectSourceProcessingRecipe } from '../../processingRecipe/selectors/selectSourceProcessingRecipe';
import { selectCurrentSelection } from '../../selection/selectors';

/** Everything the snapshot reads, now: the store through its selectors, the camera from the overlay's view. */
export function* snapshotSourcesSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    const exportFiles = yield* contextSaga('exportFiles');
    const skycells = yield* currentSkycellsSaga();
    const mix = yield* currentMixSaga();
    const selection: Selection = yield select(selectCurrentSelection);
    const recipe: ProcessingRecipe = yield select(selectCurrentProcessingRecipe);
    const source: ProcessingRecipe | undefined = yield select(selectSourceProcessingRecipe);
    const saved: Record<string, ProcessingRecipe> = yield select(selectSaved);
    const modified: boolean = yield select(selectIsModified);
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    // The whole slice, not its opacity alone: a number beside the boolean above makes the generator's next type never.
    const layers: LayersState = yield select(selectLayers);
    const request: ExportRequest = yield select(selectExportRequest);
    const estimate: ExportEstimate | null = yield select(selectExportEstimate);
    const mosaic: MosaicState = yield select(selectMosaic);
    const sources: SnapshotSources = {
        when: new Date().toISOString(),
        view: adapter.overlayHost.readView(),
        selection,
        skycells,
        recipe,
        source,
        saved,
        modified,
        mix,
        display,
        layers,
        request,
        estimate,
        delivery: exportFiles?.deliveries[request.format] ?? null,
        mosaic,
    };
    return sources;
}
