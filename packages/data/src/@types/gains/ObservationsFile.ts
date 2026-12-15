import type { PairObservations } from './PairObservations';

/**
 * A parsed observations file: the constants of its first line (as JSON text)
 * and the pairs after it.
 */
export type ObservationsFile = { constants: string; pairs: PairObservations[] };
