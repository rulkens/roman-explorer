import type { GainBin } from './GainBin';

/**
 * Two gain keys' binned samples in one cell (one visit pair), raw and ungated: `measure-gains`
 * writes them, `poolKeyPair` fits them. Always a < b by string; `bins` has x from b, y from a.
 */
export type GainObservation = { a: string; b: string; bins: GainBin[] };
