import type { Step } from './Step';

/**
 * A render recipe: the steps from a coadd's floats to the coloured pixel, as versioned JSON.
 * Steps run in a fixed order and each kind appears at most once.
 * `updatedAt` is an ISO time, '' when the file has none.
 */
export type Recipe = { version: 1; id: string; name: string; updatedAt: string; steps: Step[] };
