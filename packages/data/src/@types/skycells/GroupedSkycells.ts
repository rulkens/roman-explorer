import type { CoaddRef } from '../levels/CoaddRef';
import type { Skycell } from './Skycell';

/**
 * The skycells built from the inventory's L3 rows, sorted by name.
 * `dropped` counts the L3 rows lost to an unparsable `s_region`.
 * `visits` gives, by each pair's fileSetName, the visits a build combines, in rule order (the first is the key).
 */
export type GroupedSkycells = {
    skycells: Skycell[];
    dropped: number;
    visits: ReadonlyMap<string, CoaddRef[]>;
};
