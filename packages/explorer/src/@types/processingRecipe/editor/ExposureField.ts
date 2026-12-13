import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';

/**
 * One step field shown as a slider on the area panel itself (`EXPOSURE_FIELDS`).
 * Names a `FieldSpec` in STEP_REGISTRY by its step `kind` and param `key`.
 */
export type ExposureField = { kind: StepKind; key: string };
