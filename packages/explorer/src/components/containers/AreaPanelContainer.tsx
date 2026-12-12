import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { channelChosen, opacityChanged } from '../../store/color/colorSlice';
import { selectionCleared } from '../../store/selection/selectionSlice';
import { useAppDispatch, useAppSelector, useSkycellCache } from '../../store/hooks';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { formatExposure } from '../../utils/selection/formatExposure';
import { programIds } from '../../utils/selection/programIds';
import { resolveRgb } from '../../utils/color/resolveRgb';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { typicalExposure } from '../../utils/selection/typicalExposure';
import AreaPanel from '../AreaPanel/AreaPanel';

// Nothing to pick from while the panel shows a message instead of controls.
const NO_RGB = { r: '', g: '', b: '' };

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const selection = useAppSelector((state) => state.selection.current);
    const tooWide = useAppSelector((state) => state.skycells.area.status === 'tooWide');
    const { override, opacity } = useAppSelector((state) => state.color);
    const mosaic = useAppSelector((state) => state.mosaic);
    const cache = useSkycellCache();
    // The cache is one mutable object: the generation it was read at is what tells memo to redo.
    const generation = useAppSelector((state) => state.skycells.generation);

    const skycells = useMemo(
        () => resolveSelection(selection, cache, tooWide),
        [selection, cache, generation, tooWide],
    );
    const coverage = useMemo(() => coverageByFilter(skycells), [skycells]);
    if (selection.kind === 'none') return null;

    const hasColour = !tooWide && coverage.length > 0;
    return (
        <AreaPanel
            tooWide={tooWide}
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
