import type { Skycell } from './Skycell';

/**
 * The skycells built from the inventory's L3 rows, sorted by name.
 * `dropped` counts the L3 rows lost to an unparsable `s_region`.
 */
export type GroupedSkycells = { skycells: Skycell[]; dropped: number };
