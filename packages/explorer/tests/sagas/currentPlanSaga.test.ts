import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga } from 'redux-saga';
import { expect, test } from 'vitest';
import type { MosaicPlan } from '../../src/@types/mosaic/MosaicPlan';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import { currentPlanSaga } from '../../src/store/mosaic/mosaicSaga/currentPlanSaga';

const entry = (filter: string) => ({
    filter,
    fileSetName: `set_${filter.toLowerCase()}`,
    program: 1,
    exposureTime: 100,
});
const cell: Skycell = {
    name: 'c1',
    corners: [],
    programs: [],
    filters: ['F106', 'F129', 'F158', 'F213'].map(entry),
};

test("the person's mix reaches the plan's layers, restricted to the area, with picked and auto colours", async () => {
    const skycellCache = createSkycellCache();
    mergeSkycells(skycellCache, [cell], []);
    const state = {
        selection: { current: { kind: 'skycells', names: ['c1'] } },
        skycells: { area: { status: 'ready' } },
        color: { mix: [{ filter: 'F106', color: [1, 0, 1] }, { filter: 'F213' }], opacity: 1 },
    };
    const plan: MosaicPlan = await runSaga(
        { getState: () => state, context: { skycellCache } },
        currentPlanSaga,
    ).toPromise();

    if (plan.status !== 'ok') throw new Error('expected ok');
    expect(plan.tiles[0].layers.map((layer) => layer.coadd.fileSetName)).toEqual([
        'set_f106',
        'set_f213',
    ]);
    expect(plan.tiles[0].layers.map((layer) => layer.color)).toEqual([
        [1, 0, 1],
        [1, 0, 0],
    ]);
});
