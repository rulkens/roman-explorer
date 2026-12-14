import type { GainObservation } from './GainObservation';

/**
 * One measured pair's line in an observations file: its edges, possibly none.
 * A pair with no edge is still written, so a rerun skips it.
 */
export type PairObservations = { pair: string; observations: GainObservation[] };
