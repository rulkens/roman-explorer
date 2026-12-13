import { memo, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourMode } from '@roman-explorer/shared/@types/recipe/ColourMode';
import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { MixLayer } from '../../@types/color/MixLayer';
import { COLOUR_MODES } from '../../recipes/steps/colourStep.constants';
import { mixChanged } from '../../store/color/actions';
import { selectMix } from '../../store/color/selectors';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectMosaic, selectSigmaAvailable } from '../../store/mosaic/selectors';
import { stepEnabled, stepPatched, stepReset } from '../../store/recipe/actions';
import { selectCurrentRecipe } from '../../store/recipe/selectors/selectCurrentRecipe';
import { layerColours } from '../../utils/color/layerColours';
import { mixAfterPick } from '../../utils/color/mixAfterPick';
import { luminanceFilter } from '../../utils/recipe/luminanceFilter';
import { stepIdles } from '../../utils/recipe/stepIdles';
import { measuredRange } from '../../utils/display/measuredRange';
import { stepOf } from '../../utils/recipe/stepOf';
import { stepSummary } from '../../utils/recipe/stepSummary';
import { withFilterOverride } from '../../utils/recipe/withFilterOverride';
import StepEditor from '../recipe/StepEditor/StepEditor';
import { backgroundSummary } from '../recipe/StepEditor/StepEditor.constants';

export type StepEditorContainerProps = {
    /** The area's effective mix, as the panel shows it. */
    readonly mix: MixLayer[];
};

function StepEditorContainer({ mix }: StepEditorContainerProps): ReactNode {
    const dispatch = useAppDispatch();
    const recipe = useAppSelector(selectCurrentRecipe);
    const picked = useAppSelector(selectMix);
    const { stats, offsets } = useAppSelector(selectMosaic);
    const sigmaAvailable = useAppSelector(selectSigmaAvailable);

    const filters = useMemo(() => mix.map((layer) => layer.filter), [mix]);
    const luminance = luminanceFilter(recipe);
    const hued = useMemo(() => filters.filter((f) => f !== luminance), [filters, luminance]);
    // From the pooled stats alone, so neither an override nor the colour mode hides a measurement.
    const { low, high } = stepOf(recipe, 'normalise');
    const measured = useMemo(
        () =>
            Object.fromEntries(
                filters.flatMap((filter) =>
                    stats[filter] ? [[filter, measuredRange(stats[filter], low, high)]] : [],
                ),
            ),
        [filters, stats, low, high],
    );
    const idles = useMemo(
        () => stepIdles(recipe.steps, { sigmaAvailable, mixed: filters }),
        [recipe.steps, sigmaAvailable, filters],
    );
    const summaries = useMemo(() => {
        const out: Partial<Record<StepKind, string>> = Object.fromEntries(
            recipe.steps.map((step) => [step.kind, stepSummary(step)]),
        );
        for (const [kind, note] of Object.entries(idles))
            out[kind as StepKind] = `${out[kind as StepKind]} · ${note}`;
        if (out.background)
            out.background = backgroundSummary(out.background, Object.keys(offsets).length);
        return out;
    }, [recipe.steps, offsets, idles]);

    function onField(kind: StepKind, key: string, value: unknown) {
        if (kind !== 'colour' || key !== 'mode') {
            dispatch(stepPatched({ kind, patch: { [key]: value } }));
            return;
        }
        // A patch merges, so the old mode's fields would linger: start the step afresh.
        // Fixed starts from the spread hues, the colours on screen unless a map was.
        const mode = value as ColourMode['mode'];
        const colours = layerColours(COLOUR_MODES.spread, mix, luminance);
        const patch = mode === 'fixed' ? { ...COLOUR_MODES.fixed, colours } : COLOUR_MODES[mode];
        dispatch(stepReset('colour'));
        dispatch(stepPatched({ kind: 'colour', patch }));
    }
    function onFilterNumber(filter: FilterId, field: keyof FilterNormalise, value?: number) {
        const { perFilter } = stepOf(recipe, 'normalise');
        const next = withFilterOverride(perFilter, filter, field, value);
        dispatch(stepPatched({ kind: 'normalise', patch: { perFilter: next } }));
    }
    function onFilterColour(filter: FilterId, colour: Vec3) {
        const step = stepOf(recipe, 'colour');
        if (step.mode !== 'fixed') return;
        const colours = { ...step.colours, [filter]: colour };
        dispatch(stepPatched({ kind: 'colour', patch: { colours } }));
        // A pick beats the recipe's colour, so while one stands the swatch would move nothing.
        if (mix.some((layer) => layer.filter === filter && layer.color))
            dispatch(mixChanged(mixAfterPick(picked ?? mix, filter, 'auto')));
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
            hued={hued}
            measured={measured}
            sigmaAvailable={sigmaAvailable}
            idles={idles}
            onEnable={onEnable}
            onField={onField}
            onFilterNumber={onFilterNumber}
            onFilterColour={onFilterColour}
            onReset={onReset}
        />
    );
}

export default memo(StepEditorContainer);
