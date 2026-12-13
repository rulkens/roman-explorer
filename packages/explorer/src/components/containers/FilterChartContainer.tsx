import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { MixPick } from '../../@types/color/MixPick';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectAreaColours } from '../../store/@global/selectors/selectAreaColours';
import { selectAreaCoverage } from '../../store/@global/selectors/selectAreaCoverage';
import { selectAreaMix } from '../../store/@global/selectors/selectAreaMix';
import { selectAreaSkycellCount } from '../../store/@global/selectors/selectAreaSkycellCount';
import { selectDrawnRecipe } from '../../store/@global/selectors/selectDrawnRecipe';
import { mixChanged } from '../../store/processingRecipe/actions';
import { selectMix } from '../../store/processingRecipe/selectors/selectMix';
import { mixAfterPick } from '../../utils/color/mixAfterPick';
import { luminanceFilter } from '../../utils/processingRecipe/luminanceFilter';
import { stepOf } from '../../utils/processingRecipe/steps/stepOf';
import FilterChart from '../FilterChart/FilterChart';

/** The selected area's filter chart; the hover card draws its own from the hovered skycell. */
function FilterChartContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const coverage = useAppSelector(selectAreaCoverage);
    const skycellCount = useAppSelector(selectAreaSkycellCount);
    const shown = useAppSelector(selectAreaMix);
    const colours = useAppSelector(selectAreaColours);
    const drawn = useAppSelector(selectDrawnRecipe);
    const mix = useAppSelector(selectMix);
    // A pick edits the processing recipe's whole mix, so entries this area lacks survive it.
    const onPick = useCallback(
        (filter: string, pick: MixPick) =>
            dispatch(mixChanged(mixAfterPick(mix, coverage, filter, pick))),
        [dispatch, mix, coverage],
    );
    return (
        <FilterChart
            coverage={coverage}
            skycellCount={skycellCount}
            mix={shown}
            colours={colours}
            luminance={luminanceFilter(drawn)}
            colormap={stepOf(drawn, 'colour').mode === 'colormap'}
            onPick={onPick}
        />
    );
}

export default memo(FilterChartContainer);
