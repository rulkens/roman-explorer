import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { expect, test } from 'vitest';
import type { OkMosaicPlan } from '../../src/@types/mosaic/OkMosaicPlan';
import { watchedBuilds } from '../../src/utils/mosaic/watchedBuilds';

/** One tile per RA, each with an F158 coadd named for it; only the first is left to build. */
const planAt = (...ras: number[]): OkMosaicPlan => ({
    status: 'ok',
    coldBuildLevel: 3,
    tiles: ras.map((ra) => ({
        name: `t${ra}`,
        corners: [[ra, 0] as Vec2],
        layers: [{ filter: 'F158', coadd: { program: 1, fileSetName: `c${ra}` } }],
    })),
    striped: [],
    toBuild: [`c${ras[0]}`],
});

test('watchedBuilds follows every coadd the plan draws, previewed or not, when they fit the cap', () => {
    expect(watchedBuilds(planAt(3, 1, 2), [0, 0], 3)).toEqual(['c1', 'c2', 'c3']);
});

test('watchedBuilds over the cap follows the coadds nearest the centre', () => {
    expect(watchedBuilds(planAt(4, 1, 2, 3), [0, 0], 2)).toEqual(['c1', 'c2']);
});
