import type { GainObservation } from './GainObservation';

/**
 * One measured stacked pair's line in an observations file: its observations, possibly none.
 * A pair with none is still written, so a rerun skips it.
 */
export type PairObservations = { pair: string; observations: GainObservation[] };
