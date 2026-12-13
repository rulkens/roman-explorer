import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { mosaicRetried } from '../../store/mosaic/actions';
import { mixChanged } from '../../store/processingRecipe/actions';
import { selectionCleared } from '../../store/selection/actions';
import { useAppDispatch, useAppSelector, useSkycellCache } from '../../store/hooks';
import { layerColours } from '../../utils/color/layerColours';
import { mixAfterPick } from '../../utils/color/mixAfterPick';
import { mixFor } from '../../utils/color/mixFor';
import { mixedLuminance } from '../../utils/processingRecipe/mixedLuminance';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { formatExposure } from '../../utils/selection/formatExposure';
import { programIds } from '../../utils/selection/programIds';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { typicalExposure } from '../../utils/selection/typicalExposure';
import AreaPanel from '../AreaPanel/AreaPanel';
import ExposureControlsContainer from './ExposureControlsContainer';
import ProcessingRecipeRowContainer from './ProcessingRecipeRowContainer';
import StepEditorContainer from './StepEditorContainer';
import { selectMosaic } from '../../store/mosaic/selectors';
import { selectColourStep } from '../../store/processingRecipe/selectors/selectColourStep';
import { selectLuminanceFilter } from '../../store/processingRecipe/selectors/selectLuminanceFilter';
import { selectMix } from '../../store/processingRecipe/selectors/selectMix';
import { selectCurrentSelection } from '../../store/selection/selectors';
import { selectAreaStatus, selectGeneration } from '../../store/skycells/selectors';

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const selection = useAppSelector(selectCurrentSelection);
    const areaStatus = useAppSelector(selectAreaStatus);
    const tooWide = areaStatus === 'tooWide';
    const mix = useAppSelector(selectMix);
    const colourStep = useAppSelector(selectColourStep);
    const luminance = useAppSelector(selectLuminanceFilter);
    const mosaic = useAppSelector(selectMosaic);
    const cache = useSkycellCache();
    // The cache is one mutable object: the generation it was read at is what tells memo to redo.
    const generation = useAppSelector(selectGeneration);

    const skycells = useMemo(
        () => resolveSelection(selection, cache, tooWide),
        [selection, cache, generation, tooWide],
    );
    const coverage = useMemo(() => coverageByFilter(skycells), [skycells]);
    const hasColour = !tooWide && coverage.length > 0;
    const shown = useMemo(
        () => (hasColour ? mixFor(coverage, mix) : []),
        [hasColour, coverage, mix],
    );
    const colours = useMemo(
        () => layerColours(colourStep, shown, luminance),
        [colourStep, shown, luminance],
    );
    const shownLuminance = mixedLuminance(luminance, shown);
    if (selection.kind === 'none') return null;

    return (
        <AreaPanel
            areaStatus={areaStatus}
            skycellCount={skycells.length}
            coverage={coverage}
            programs={programIds(skycells)}
            exposure={formatExposure(typicalExposure(skycells))}
            mix={shown}
            colours={colours}
            luminance={shownLuminance}
            colormap={colourStep.mode === 'colormap'}
            mosaic={mosaic}
            processingRecipeControls={
                <>
                    <ProcessingRecipeRowContainer />
                    <ExposureControlsContainer mix={shown} />
                </>
            }
            steps={<StepEditorContainer mix={shown} />}
            devServer={import.meta.env.DEV}
            // A pick edits the processing recipe's whole mix, so entries this area lacks survive it.
            onPick={(filter, pick) =>
                dispatch(mixChanged(mixAfterPick(mix, coverage, filter, pick)))
            }
            onRetry={() => dispatch(mosaicRetried())}
            onRestart={() => location.reload()}
            onClose={() => dispatch(selectionCleared())}
        />
    );
}

export default AreaPanelContainer;
