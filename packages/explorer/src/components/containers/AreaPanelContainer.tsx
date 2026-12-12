import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { mixChanged } from '../../store/color/actions';
import { stepPatched } from '../../store/recipe/actions';
import { selectionCleared } from '../../store/selection/actions';
import { useAppDispatch, useAppSelector, useSkycellCache } from '../../store/hooks';
import { layerColours } from '../../utils/color/layerColours';
import { mixAfterPick } from '../../utils/color/mixAfterPick';
import { mixFor } from '../../utils/color/mixFor';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { formatExposure } from '../../utils/selection/formatExposure';
import { programIds } from '../../utils/selection/programIds';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { typicalExposure } from '../../utils/selection/typicalExposure';
import AreaPanel from '../AreaPanel/AreaPanel';
import { selectMix } from '../../store/color/selectors';
import { selectMosaic } from '../../store/mosaic/selectors';
import { selectColourStep, selectDisplayStep } from '../../store/recipe/selectors';
import { selectCurrentSelection } from '../../store/selection/selectors';
import { selectAreaStatus, selectGeneration } from '../../store/skycells/selectors';

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const selection = useAppSelector(selectCurrentSelection);
    const areaStatus = useAppSelector(selectAreaStatus);
    const tooWide = areaStatus === 'tooWide';
    const mix = useAppSelector(selectMix);
    const colourStep = useAppSelector(selectColourStep);
    const { opacity } = useAppSelector(selectDisplayStep);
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
    const colours = useMemo(() => layerColours(colourStep, shown), [colourStep, shown]);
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
            opacity={opacity}
            mosaic={mosaic}
            // A pick edits the person's mix, so picked filters this area lacks survive it.
            onPick={(filter, pick) =>
                dispatch(mixChanged(mixAfterPick(mix ?? shown, filter, pick)))
            }
            onOpacity={(value) =>
                dispatch(stepPatched({ kind: 'display', patch: { opacity: value } }))
            }
            onClose={() => dispatch(selectionCleared())}
        />
    );
}

export default AreaPanelContainer;
