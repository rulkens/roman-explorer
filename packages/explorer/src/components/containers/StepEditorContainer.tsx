import { memo, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ColourMode } from '@roman-explorer/shared/@types/recipe/ColourMode';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { COLOUR_MODES } from '../../recipes/steps/colourStep.constants';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectMosaic } from '../../store/mosaic/selectors';
import { stepEnabled, stepPatched, stepReset } from '../../store/recipe/actions';
import { selectCurrentRecipe } from '../../store/recipe/selectors/selectCurrentRecipe';
import { measuredRanges } from '../../utils/display/measuredRanges';
import { drawnStep } from '../../utils/fields/drawnStep';
import { everyFilterHasSigma } from '../../utils/levels/everyFilterHasSigma';
import { mixMeasured } from '../../utils/display/mixMeasured';
import { stepIdles } from '../../utils/recipe/editor/stepIdles';
import { stepOf } from '../../utils/recipe/stepOf';
import { stepSummaries } from '../../utils/recipe/editor/stepSummaries';
import { withFilterOverride } from '../../utils/recipe/editor/withFilterOverride';
import StepEditor from '../recipe/StepEditor/StepEditor';

/**
 * Props of the container that wires the step editor to the current recipe.
 * Only the mix comes in: its filters pick the per-filter rows and their measurements.
 */
export type StepEditorContainerProps = {
    /** The area's effective mix, as the panel shows it. */
    readonly mix: MixLayer[];
};

function StepEditorContainer({ mix }: StepEditorContainerProps): ReactNode {
    const dispatch = useAppDispatch();
    const recipe = useAppSelector(selectCurrentRecipe);
    const { stats, offsets, sigmas } = useAppSelector(selectMosaic);
    const filters = useMemo(() => mix.map((layer) => layer.filter), [mix]);
    const sigmaAvailable = useMemo(() => everyFilterHasSigma(sigmas, filters), [sigmas, filters]);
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
    // Summarise what draws: noise softening without σ draws Softness.
    const summaries = useMemo(
        () =>
            stepSummaries(
                recipe.steps.map((step) => drawnStep(step, sigmaAvailable)),
                idles,
                Object.keys(offsets).length,
            ),
        [recipe.steps, sigmaAvailable, idles, offsets],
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
