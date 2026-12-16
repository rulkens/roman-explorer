import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { RootState } from '../../../@types/store/RootState';
import { mosaicDisplay } from '../../../utils/display/mosaicDisplay';
import { selectMosaic } from '../../mosaic/selectors/selectMosaic';
import { selectCurrentProcessingRecipe } from '../../processingRecipe/selectors/selectCurrentProcessingRecipe';

/**
 * Everything that restyles the mosaic without rebuilding it. `mix` is the area's effective mix
 * (`currentMixSaga`): resolving a null mix needs the skycell cache. A fresh object per call, so sagas only.
 */
export function selectMosaicDisplay(state: RootState, mix: MixLayer[]): MosaicDisplay {
    const { stats, offsets, sigmas, planes } = selectMosaic(state);
    return mosaicDisplay(selectCurrentProcessingRecipe(state), mix, stats, offsets, sigmas, planes);
}
