import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { expect, test } from 'vitest';
import type { OkMosaicPlan } from '../../src/@types/mosaic/OkMosaicPlan';
import { watchedBuilds } from '../../src/utils/mosaic/watchedBuilds';

/** One tile per RA, each with an F158 coadd named for it, all of them to build. */
const planAt = (...ras: number[]): OkMosaicPlan => ({
    status: 'ok',
    coldBuildLevel: 3,
    tiles: ras.map((ra) => ({
        name: `t${ra}`,
        corners: [[ra, 0] as Vec2],
        layers: [{ filter: 'F158', coadd: { program: 1, fileSetName: `c${ra}` } }],
    })),
    striped: [],
    toBuild: ras.map((ra) => `c${ra}`),
});
const landed = { c1: {} as LevelManifest };

test('watchedBuilds follows every pair to build when they fit the cap', () => {
    const plan = { ...planAt(3, 1, 2), toBuild: ['c3', 'c1'] };
    expect(watchedBuilds(plan, [0, 0], landed, 2)).toEqual(['c1', 'c3']);
});

test('watchedBuilds over the cap follows the nearest pairs whose manifest has not landed', () => {
    expect(watchedBuilds(planAt(4, 1, 2, 3), [0, 0], landed, 2)).toEqual(['c2', 'c3']);
});
