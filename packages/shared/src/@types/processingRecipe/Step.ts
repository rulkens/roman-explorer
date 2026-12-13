import type { StepParams } from './StepParams';

/**
 * One render step of a processing recipe, told apart by `kind`; a parsed processing recipe holds every kind.
 * `enabled` false keeps the step's values but draws it as absent; a required step is always enabled.
 */
export type Step = StepParams & { enabled: boolean };
