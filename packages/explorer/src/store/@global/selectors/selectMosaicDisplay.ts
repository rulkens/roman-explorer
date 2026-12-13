import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { RootState } from '../../../@types/store/RootState';
import { mosaicDisplay } from '../../../utils/display/mosaicDisplay';
import { selectMosaic } from '../../mosaic/selectors';
import { selectCurrentRecipe } from '../../recipe/selectors/selectCurrentRecipe';

/**
 * Everything that restyles the mosaic without rebuilding it. `mix` is the area's effective mix
 * (`currentMixSaga`): resolving a null mix needs the skycell cache. A fresh object per call, so sagas only.
 */
export function selectMosaicDisplay(state: RootState, mix: MixLayer[]): MosaicDisplay {
    const { stats, offsets, sigmas } = selectMosaic(state);
    return mosaicDisplay(selectCurrentRecipe(state), mix, stats, offsets, sigmas);
}
