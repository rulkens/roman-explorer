import { memo, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ColourMode } from '@roman-explorer/shared/@types/processingRecipe/ColourMode';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { COLOUR_MODES } from '../../../processingRecipes/steps/colour/colourStep.constants';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import { selectAreaMix } from '../../../store/@global/selectors/selectAreaMix';
import { selectDrawnRecipe } from '../../../store/@global/selectors/selectDrawnRecipe';
import { selectPrepStages } from '../../../store/builds/selectors';
import { selectMeasuredPools } from '../../../store/mosaic/selectors/selectMeasuredPools';
import { selectMosaicDrawing } from '../../../store/mosaic/selectors/selectMosaicDrawing';
import {
    stepEnabled,
    stepPatched,
    stepReplaced,
    stepReset,
} from '../../../store/processingRecipe/actions';
import { selectCurrentProcessingRecipe } from '../../../store/processingRecipe/selectors/selectCurrentProcessingRecipe';
import { selectSourceProcessingRecipe } from '../../../store/processingRecipe/selectors/selectSourceProcessingRecipe';
import { measuredRanges } from '../../../utils/display/measuredRanges';
import { everyFilterHasSigma } from '../../../utils/levels/everyFilterHasSigma';
import { mixMeasured } from '../../../utils/display/mixMeasured';
import { stepIdles } from '../../../utils/processingRecipe/editor/stepIdles';
import { inertSteps } from '../../../utils/processingRecipe/inertSteps';
import { stepOf } from '../../../utils/processingRecipe/steps/stepOf';
import { withFilterOverride } from '../../../utils/processingRecipe/editor/withFilterOverride';
import StepEditor from '../../processingRecipe/StepEditor/StepEditor';

/** The step editor on the current processing recipe; the area's mix picks the per-filter rows. */
function StepEditorContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const mix = useAppSelector(selectAreaMix);
    const processingRecipe = useAppSelector(selectCurrentProcessingRecipe);
    const source = useAppSelector(selectSourceProcessingRecipe);
    const drawn = useAppSelector(selectDrawnRecipe);
    const prepStages = useAppSelector(selectPrepStages);
    const { stats, sigmas } = useAppSelector(selectMeasuredPools);
    const drawing = useAppSelector(selectMosaicDrawing);
    const filters = useMemo(() => mix.map((layer) => layer.filter), [mix]);
    const sigmaAvailable = useMemo(() => everyFilterHasSigma(sigmas, filters), [sigmas, filters]);
    // From the pooled stats alone, so neither an override nor the colour mode hides a measurement.
    const { low, high, perFilter } = stepOf(processingRecipe, 'normalise');
    const measured = useMemo(
        () => measuredRanges({ low, high }, filters, stats),
        [filters, stats, low, high],
    );
    // From the drawn steps: a step drawn as off is not idle, it draws nothing by design.
    const idles = useMemo(
        () =>
            stepIdles(drawn.steps, {
                drawing,
                sigmaAvailable,
                mixMeasured: mixMeasured(filters, stats),
            }),
        [drawn.steps, drawing, sigmaAvailable, filters, stats],
    );
    const hidden = useMemo(() => inertSteps(processingRecipe), [processingRecipe]);

    // Stable handlers: RenderStepRow is memo'd, so only the step an edit changed re-renders.
    const onField = useCallback(
        (kind: StepKind, key: string, value: unknown) => {
            if (kind !== 'colour' || key !== 'mode') {
                dispatch(stepPatched({ kind, patch: { [key]: value } }));
                return;
            }
            // A patch merges, so the old mode's fields would linger: the mode's own step replaces it.
            dispatch(stepReplaced(COLOUR_MODES[value as ColourMode['mode']]));
        },
        [dispatch],
    );
    const onFilterNumber = useCallback(
        (filter: FilterId, field: keyof FilterNormalise, value?: number) => {
            const next = withFilterOverride(perFilter, filter, field, value);
            dispatch(stepPatched({ kind: 'normalise', patch: { perFilter: next } }));
        },
        [dispatch, perFilter],
    );
    const onEnable = useCallback(
        (kind: StepKind, on: boolean) => dispatch(stepEnabled({ kind, on })),
        [dispatch],
    );
    const onReset = useCallback((kind: StepKind) => dispatch(stepReset(kind)), [dispatch]);

    return (
        <StepEditor
            steps={processingRecipe.steps}
            source={source}
            filters={filters}
            measured={measured}
            sigmaAvailable={sigmaAvailable}
            idles={idles}
            hidden={hidden}
            prepStages={prepStages}
            onEnable={onEnable}
            onField={onField}
            onFilterNumber={onFilterNumber}
            onReset={onReset}
        />
    );
}

export default memo(StepEditorContainer);
