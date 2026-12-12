import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { channelChosen, opacityChanged } from '../../store/color/actions';
import { selectionCleared } from '../../store/selection/actions';
import { useAppDispatch, useAppSelector, useSkycellCache } from '../../store/hooks';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { formatExposure } from '../../utils/selection/formatExposure';
import { programIds } from '../../utils/selection/programIds';
import { resolveRgb } from '../../utils/color/resolveRgb';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { typicalExposure } from '../../utils/selection/typicalExposure';
import { NO_RGB } from '../../utils/color/rgb.constants';
import AreaPanel from '../AreaPanel/AreaPanel';
import { selectColor } from '../../store/color/selectors';
import { selectMosaic } from '../../store/mosaic/selectors';
import { selectCurrentSelection } from '../../store/selection/selectors';
import { selectAreaStatus, selectGeneration } from '../../store/skycells/selectors';

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const selection = useAppSelector(selectCurrentSelection);
    const areaStatus = useAppSelector(selectAreaStatus);
    const tooWide = areaStatus === 'tooWide';
    const { override, opacity } = useAppSelector(selectColor);
    const mosaic = useAppSelector(selectMosaic);
    const cache = useSkycellCache();
    // The cache is one mutable object: the generation it was read at is what tells memo to redo.
    const generation = useAppSelector(selectGeneration);

    const skycells = useMemo(
        () => resolveSelection(selection, cache, tooWide),
        [selection, cache, generation, tooWide],
    );
    const coverage = useMemo(() => coverageByFilter(skycells), [skycells]);
    if (selection.kind === 'none') return null;

    const hasColour = !tooWide && coverage.length > 0;
    return (
        <AreaPanel
            areaStatus={areaStatus}
            skycellCount={skycells.length}
            coverage={coverage}
            programs={programIds(skycells)}
            exposure={formatExposure(typicalExposure(skycells))}
            rgb={hasColour ? resolveRgb(coverage, override) : NO_RGB}
            opacity={opacity}
            mosaic={mosaic}
            onChannel={(channel, filter) => dispatch(channelChosen({ channel, filter }))}
            onOpacity={(value) => dispatch(opacityChanged(value))}
            onClose={() => dispatch(selectionCleared())}
        />
    );
}

export default AreaPanelContainer;
