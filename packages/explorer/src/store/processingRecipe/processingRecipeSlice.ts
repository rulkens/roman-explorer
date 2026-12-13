import { createSlice, original } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { DiskStatusChange } from '../../@types/processingRecipe/DiskStatusChange';
import type { ProcessingRecipeLibrary } from '../../@types/processingRecipe/ProcessingRecipeLibrary';
import {
    ORDERED_PARAMS,
    STEP_KINDS,
    STEP_REGISTRY,
} from '../../processingRecipes/processingRecipes.constants';
import { PRESETS, PROCESSING_RECIPE_INITIAL_STATE } from './processingRecipe.constants';

// Shared, not cloned: immer edits a copy, so a patched step never writes through to the registry.
const defaultStep = (kind: StepKind): Step => STEP_REGISTRY[kind].defaults;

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
            const steps = state.current.steps;
            const has = steps.some((s) => s.kind === kind);
            if (STEP_REGISTRY[kind].required || has === on) return;
            state.current.steps = on
                ? [...steps, defaultStep(kind)].sort(
                      (a, b) => STEP_KINDS.indexOf(a.kind) - STEP_KINDS.indexOf(b.kind),
                  )
                : steps.filter((s) => s.kind !== kind);
        },
        stepReset(state, action: PayloadAction<StepKind>) {
            const at = state.current.steps.findIndex((s) => s.kind === action.payload);
            if (at >= 0) state.current.steps[at] = defaultStep(action.payload);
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
