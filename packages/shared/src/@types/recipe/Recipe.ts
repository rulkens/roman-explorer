import type { Step } from './Step';

/** The persisted render recipe (versioned JSON); steps run in a fixed order and each kind appears at most once. */
export type Recipe = { version: 1; id: string; name: string; updatedAt: string; steps: Step[] };
