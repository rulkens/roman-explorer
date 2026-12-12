import { useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { shallowEqual } from 'react-redux';
import type { RootState } from '../../@types/store/RootState';
import { channelChosen, opacityChanged } from '../../store/color/actions';
import { selectionCleared } from '../../store/selection/actions';
import { useAppDispatch, useAppSelector, useSkycellCache } from '../../store/hooks';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { formatExposure } from '../../utils/selection/formatExposure';
import { programIds } from '../../utils/selection/programIds';
import { rgbAfterToggle } from '../../utils/color/rgbAfterToggle';
import { selectedFromRgb } from '../../utils/color/selectedFromRgb';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { typicalExposure } from '../../utils/selection/typicalExposure';
import { NO_RGB } from '../../utils/color/rgb.constants';
import AreaPanel from '../AreaPanel/AreaPanel';
import { selectOpacity, selectResolvedRgb } from '../../store/color/selectors';
import { selectMosaic } from '../../store/mosaic/selectors';
import { selectCurrentSelection } from '../../store/selection/selectors';
import { selectAreaStatus, selectGeneration } from '../../store/skycells/selectors';

function AreaPanelContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const selection = useAppSelector(selectCurrentSelection);
    const areaStatus = useAppSelector(selectAreaStatus);
    const tooWide = areaStatus === 'tooWide';
    const opacity = useAppSelector(selectOpacity);
    const mosaic = useAppSelector(selectMosaic);
    const cache = useSkycellCache();
    // The cache is one mutable object: the generation it was read at is what tells memo to redo.
    const generation = useAppSelector(selectGeneration);

    const skycells = useMemo(
        () => resolveSelection(selection, cache, tooWide),
        [selection, cache, generation, tooWide],
    );
    const coverage = useMemo(() => coverageByFilter(skycells), [skycells]);
    const selectRgb = useCallback(
        (state: RootState) => selectResolvedRgb(state, coverage),
        [coverage],
    );
    const resolvedRgb = useAppSelector(selectRgb, shallowEqual);
    if (selection.kind === 'none') return null;

    const hasColour = !tooWide && coverage.length > 0;
    const rgb = hasColour ? resolvedRgb : NO_RGB;
    const onToggle = (filter: string) => {
        const next = rgbAfterToggle(rgb, filter);
        if (!next) return;
        for (const channel of ['r', 'g', 'b'] as const) {
            if (next[channel] !== rgb[channel]) {
                dispatch(channelChosen({ channel, filter: next[channel] }));
            }
        }
    };
    return (
        <AreaPanel
            areaStatus={areaStatus}
            skycellCount={skycells.length}
            coverage={coverage}
            programs={programIds(skycells)}
            exposure={formatExposure(typicalExposure(skycells))}
            selected={hasColour ? selectedFromRgb(rgb) : []}
            opacity={opacity}
            mosaic={mosaic}
            onToggle={onToggle}
            onOpacity={(value) => dispatch(opacityChanged(value))}
            onClose={() => dispatch(selectionCleared())}
        />
    );
}

export default AreaPanelContainer;
