import type { Selection } from '../../selection/Selection';

/**
 * The selection slice: what the user has picked on the sky.
 * Clearing sets `current` to `{ kind: 'none' }`, never null.
 */
export type SelectionState = { current: Selection };
