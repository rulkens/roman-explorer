import type { GainObservation } from './GainObservation';
import type { GainRejection } from './GainRejection';

/**
 * What two visits' samples give (`pairObservations`): the accepted edges, and the gain-key
 * pairs `pairRatio` refused, each with its reason. Only `edges` reach the observations file.
 */
export type PairEdges = {
    edges: GainObservation[];
    rejected: ({ a: string; b: string } & GainRejection)[];
};
