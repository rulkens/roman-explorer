import { createSlice, original } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { StepParams } from '@roman-explorer/shared/@types/processingRecipe/StepParams';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { DiskStatusChange } from '../../@types/processingRecipe/DiskStatusChange';
import type { ProcessingRecipeLibrary } from '../../@types/processingRecipe/ProcessingRecipeLibrary';
import { ORDERED_PARAMS, STEP_REGISTRY } from '../../processingRecipes/processingRecipes.constants';
import { resetStep } from '../../utils/processingRecipe/steps/resetStep';
import { PRESETS, PROCESSING_RECIPE_INITIAL_STATE } from './processingRecipe.constants';
import { selectSourceProcessingRecipe } from './selectors/selectSourceProcessingRecipe';

export const processingRecipeSlice = createSlice({
    name: 'processingRecipe',
    initialState: PROCESSING_RECIPE_INITIAL_STATE,
    reducers: {
        processingRecipeChosen(state, action: PayloadAction<string>) {
            const processingRecipe = PRESETS[action.payload] ?? state.saved[action.payload];
            if (!processingRecipe) return;
            state.current = processingRecipe;
            // The last save's outcome belongs to the processing recipe it saved, not to this one.
            state.disk = 'unknown';
            state.diskReason = null;
        },
        // Callers pass filter-id order (mixAfterPick keeps it), the order parseProcessingRecipe gives a source.
        // Null only when a pick lands back on the area's default.
        mixChanged(state, action: PayloadAction<MixLayer[] | null>) {
            state.current.mix = action.payload;
        },
        stepPatched(
            state,
            action: PayloadAction<{ kind: StepKind; patch: Record<string, unknown> }>,
        ) {
            const { kind, patch } = action.payload;
            const step = state.current.steps.find((s) => s.kind === kind);
            if (!step) return;
            const next: Record<string, unknown> = { ...step, ...patch };
            // A crossed ORDERED_PARAMS pair would not parse back (parseProcessingRecipe), so the slider stops short of it.
            const crossed = ORDERED_PARAMS.some(
                (p) => p.kind === kind && (next[p.low] as number) >= (next[p.high] as number),
            );
            if (!crossed) Object.assign(step, patch, { kind });
        },
        stepEnabled(state, action: PayloadAction<{ kind: StepKind; on: boolean }>) {
            const { kind, on } = action.payload;
            const step = state.current.steps.find((s) => s.kind === kind);
            if (step && !STEP_REGISTRY[kind].required) step.enabled = on;
        },
        // Back to the source's values; `current` is a draft, so the source is read from the state before it.
        stepReset(state, action: PayloadAction<StepKind>) {
            const at = state.current.steps.findIndex((s) => s.kind === action.payload);
            if (at < 0) return;
            const source = selectSourceProcessingRecipe({ processingRecipe: original(state)! });
            state.current.steps[at] = resetStep(state.current.steps[at], source);
        },
        // Replaces the step's values whole, so no key of the old ones lingers; on or off stays.
        stepReplaced(state, action: PayloadAction<StepParams>) {
            const at = state.current.steps.findIndex((s) => s.kind === action.payload.kind);
            if (at >= 0)
                state.current.steps[at] = {
                    ...action.payload,
                    enabled: state.current.steps[at].enabled,
                };
        },
        // The disk write starts now.
        processingRecipeStored(state, action: PayloadAction<ProcessingRecipe>) {
            state.saved[action.payload.id] = action.payload;
            state.current = action.payload;
            state.disk = 'saving';
            state.diskReason = null;
        },
        processingRecipeDeleted(state, action: PayloadAction<string>) {
            delete state.saved[action.payload];
        },
        processingRecipeRestored(state, action: PayloadAction<ProcessingRecipe>) {
            state.saved[action.payload.id] = action.payload;
        },
        // A persisted current keeps its source's id: a preset's, or a saved processing recipe's.
        libraryLoaded(state, action: PayloadAction<ProcessingRecipeLibrary>) {
            const { saved, current, issues } = action.payload;
            state.saved = saved;
            state.issues = issues;
            // An edit or a pick made while the library loaded is newer than the stored current.
            if (current && original(state.current) === PROCESSING_RECIPE_INITIAL_STATE.current)
                state.current = current;
        },
        diskStatusChanged(state, action: PayloadAction<DiskStatusChange>) {
            const { status, reason } = action.payload;
            state.disk = status;
            state.diskReason = status === 'failed' ? (reason ?? null) : null;
        },
    },
});
