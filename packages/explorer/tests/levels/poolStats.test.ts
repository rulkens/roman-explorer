import { expect, test } from 'vitest';
import { poolStats } from '../../src/utils/levels/poolStats';
import { manifestAt } from './seams/seams.helpers';

// An edge-of-footprint coadd can have no finite pixel at level 2; a percentile of its histogram throws.
test('an all-zero histogram adds its σ but never enters stats', () => {
    const empty = {
        ...manifestAt('edge', 0, 0),
        histogram: { min: 0, max: 1, counts: [0, 0, 0] },
        sigma: { cells: 1, levels: [[0.5]] },
    };
    const full = { ...manifestAt('core', 0, 0), histogram: { min: 0, max: 1, counts: [1, 2, 3] } };
    expect(poolStats([empty])).toEqual({ stats: {}, sigmas: { F158: [[0.5]] } });
    expect(poolStats([empty, full]).stats.F158.counts).toEqual([1, 2, 3]);
});
