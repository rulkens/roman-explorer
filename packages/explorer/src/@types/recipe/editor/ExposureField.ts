import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';

/** Names one `FieldSpec` of a step in STEP_REGISTRY. */
export type ExposureField = { kind: StepKind; key: string };
