import { memo, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ColourMode } from '@roman-explorer/shared/@types/recipe/ColourMode';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { COLOUR_MODES } from '../../recipes/steps/colourStep.constants';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectMosaic, selectSigmaAvailable } from '../../store/mosaic/selectors';
import { stepEnabled, stepPatched, stepReset } from '../../store/recipe/actions';
import { selectCurrentRecipe } from '../../store/recipe/selectors/selectCurrentRecipe';
import { measuredRanges } from '../../utils/display/measuredRanges';
import { mixMeasured } from '../../utils/display/mixMeasured';
import { stepIdles } from '../../utils/recipe/editor/stepIdles';
import { stepOf } from '../../utils/recipe/stepOf';
import { stepSummaries } from '../../utils/recipe/editor/stepSummaries';
import { withFilterOverride } from '../../utils/recipe/editor/withFilterOverride';
import StepEditor from '../recipe/StepEditor/StepEditor';

export type StepEditorContainerProps = {
    /** The area's effective mix, as the panel shows it. */
    readonly mix: MixLayer[];
};

function StepEditorContainer({ mix }: StepEditorContainerProps): ReactNode {
    const dispatch = useAppDispatch();
    const recipe = useAppSelector(selectCurrentRecipe);
    const { stats, offsets } = useAppSelector(selectMosaic);
    const sigmaAvailable = useAppSelector(selectSigmaAvailable);

    const filters = useMemo(() => mix.map((layer) => layer.filter), [mix]);
    // From the pooled stats alone, so neither an override nor the colour mode hides a measurement.
    const { low, high } = stepOf(recipe, 'normalise');
    const measured = useMemo(
        () => measuredRanges({ low, high }, filters, stats),
        [filters, stats, low, high],
    );
    const idles = useMemo(
        () =>
            stepIdles(recipe.steps, {
                sigmaAvailable,
                mixed: filters,
                mixMeasured: mixMeasured(filters, stats),
            }),
        [recipe.steps, sigmaAvailable, filters, stats],
    );
    const summaries = useMemo(
        () => stepSummaries(recipe.steps, idles, Object.keys(offsets).length),
        [recipe.steps, idles, offsets],
    );

    function onField(kind: StepKind, key: string, value: unknown) {
        if (kind !== 'colour' || key !== 'mode') {
            dispatch(stepPatched({ kind, patch: { [key]: value } }));
            return;
        }
        // A patch merges, so the old mode's fields would linger: start the step afresh.
        dispatch(stepReset('colour'));
        dispatch(stepPatched({ kind: 'colour', patch: COLOUR_MODES[value as ColourMode['mode']] }));
    }
    function onFilterNumber(filter: FilterId, field: keyof FilterNormalise, value?: number) {
        const { perFilter } = stepOf(recipe, 'normalise');
        const next = withFilterOverride(perFilter, filter, field, value);
        dispatch(stepPatched({ kind: 'normalise', patch: { perFilter: next } }));
    }
    function onEnable(kind: StepKind, on: boolean) {
        dispatch(stepEnabled({ kind, on }));
    }
    function onReset(kind: StepKind) {
        dispatch(stepReset(kind));
    }

    return (
        <StepEditor
            steps={recipe.steps}
            summaries={summaries}
            filters={filters}
            measured={measured}
            sigmaAvailable={sigmaAvailable}
            idles={idles}
            onEnable={onEnable}
            onField={onField}
            onFilterNumber={onFilterNumber}
            onReset={onReset}
        />
    );
}

export default memo(StepEditorContainer);
