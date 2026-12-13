import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { hasCounts } from '@roman-explorer/data/utils/levels/hasCounts';
import { mergeHistograms } from '@roman-explorer/data/utils/levels/mergeHistograms';
import type { MeasuredPools } from '../../@types/mosaic/MeasuredPools';
import { poolSigma } from './poolSigma';

/** The pools of these coadds. An empty histogram adds its σ cells but never enters stats: every reader of stats
 * takes percentiles of it. */
export function poolStats(manifests: LevelManifest[]): MeasuredPools {
    const pools: MeasuredPools = { stats: {}, sigmas: {} };
    for (const { filter, histogram, sigma } of manifests) {
        pools.sigmas[filter] = poolSigma(pools.sigmas[filter] ?? [], sigma);
        if (!hasCounts(histogram)) continue;
        const pooled = pools.stats[filter];
        pools.stats[filter] = pooled ? mergeHistograms(pooled, histogram) : histogram;
    }
    return pools;
}
