import type { PooledPair } from './PooledPair';

/**
 * A pooled key pair the gate refused, with its fit (NaN where the fit got no data): no degree of
 * freedom left, too short a brightness lever, a slope ≤ 0, scatter beyond its errors (not one
 * scale), or a ratio too far from 1 to be a gain.
 */
export type GainRejection = PooledPair & {
    reason: 'bins' | 'lever' | 'slope' | 'scatter' | 'ratio';
};
