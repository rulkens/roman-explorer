import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { select } from 'redux-saga/effects';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import type { FrozenExport } from '../../../@types/mosaic/export/job/FrozenExport';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { Selection } from '../../../@types/selection/Selection';
import { layerColours } from '../../../utils/color/layerColours';
import { freezeExport } from '../../../utils/mosaic/export/freezeExport';
import { drawnRecipe } from '../../../utils/processingRecipe/drawnRecipe';
import { stepOf } from '../../../utils/processingRecipe/steps/stepOf';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { currentMixSaga } from '../../mosaic/mosaicSaga/currentMixSaga';
import { currentSkycellsSaga } from '../../mosaic/mosaicSaga/currentSkycellsSaga';
import { selectAreaPixelDeg } from '../../mosaic/selectors/selectAreaPixelDeg';
import { selectCurrentProcessingRecipe } from '../../processingRecipe/selectors/selectCurrentProcessingRecipe';
import { selectCurrentSelection } from '../../selection/selectors';
import { EXPORT_NOT_READY } from '../exportSaga.constants';
import { selectExportRequest } from '../selectors';

/**
 * Reads everything the export draws, once, with selects only: nothing here may await, or the picker after it loses
 * the click's user activation. The hues come from the saga's own mix (as selectAreaColours draws them), because that
 * selector resolves skycells through store.ts's cache rather than the saga context.
 */
export function* freezeExportSaga() {
    const selection: Selection = yield select(selectCurrentSelection);
    const skycells = yield* currentSkycellsSaga();
    const mix = yield* currentMixSaga();
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    const recipe: ProcessingRecipe = yield select(selectCurrentProcessingRecipe);
    const pixelDeg: number | null = yield select(selectAreaPixelDeg);
    const request: ExportRequest = yield select(selectExportRequest);
    const colours = layerColours(stepOf(drawnRecipe(recipe, mix), 'colour'), mix);
    const draft = freezeExport(request, selection, skycells, mix, colours, pixelDeg);
    if (!draft) throw new Error(EXPORT_NOT_READY);
    const { plan, encoder, filters, scene } = draft;
    const frozen: FrozenExport = { plan, encoder, display, filters, scene };
    return frozen;
}
