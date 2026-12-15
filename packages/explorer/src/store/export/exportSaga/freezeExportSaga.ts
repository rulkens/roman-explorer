import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { select } from 'redux-saga/effects';
import type { ExportJob } from '../../../@types/mosaic/export/job/ExportJob';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { Selection } from '../../../@types/selection/Selection';
import { layerColours } from '../../../utils/color/layerColours';
import { encoderFor } from '../../../utils/mosaic/export/encoding/encoderFor';
import { planExport } from '../../../utils/mosaic/export/planExport';
import { selectionOutline } from '../../../utils/mosaic/export/selectionOutline';
import { stackLayers } from '../../../utils/mosaic/export/stackLayers';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { toScene } from '../../../utils/mosaic/toScene';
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
    const filters = mix.map(({ filter }) => filter);
    const mosaic = planMosaic(skycells, filters);
    if (pixelDeg === null || mosaic.status !== 'ok') throw new Error(EXPORT_NOT_READY);
    const plan = planExport(request, selectionOutline(selection, skycells), pixelDeg, filters);
    const colours = layerColours(stepOf(drawnRecipe(recipe, mix), 'colour'), mix);
    const job: ExportJob = {
        plan,
        encoder: encoderFor(plan, stackLayers(plan, colours)),
        display,
        filters,
        scene: toScene(mosaic),
    };
    return job;
}
