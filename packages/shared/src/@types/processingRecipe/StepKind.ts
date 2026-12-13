import type { Step } from './Step';

/**
 * The name of a processing recipe step's kind, e.g. 'stretch'; the step registry is keyed by it.
 */
export type StepKind = Step['kind'];
