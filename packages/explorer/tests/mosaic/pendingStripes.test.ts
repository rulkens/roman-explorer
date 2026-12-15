import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { expect, test } from 'vitest';
import type { MosaicPlan } from '../../src/@types/mosaic/MosaicPlan';
import { pendingStripes } from '../../src/utils/mosaic/pendingStripes';

const skycell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] });
const tile = (name: string, ...fileSetNames: string[]) => ({
    name,
    corners: [],
    layers: fileSetNames.map((fileSetName) => ({
        filter: 'F158',
        coadd: { program: 1, fileSetName },
    })),
});
const plan: MosaicPlan = {
    status: 'ok',
    coldBuildLevel: 3,
    tiles: [tile('a', 'a1', 'a2'), tile('b', 'b1')],
    striped: [skycell('a'), skycell('b')],
    toBuild: ['a1', 'a2', 'b1'],
};

test('pendingStripes drops a skycell once one of its manifests is known', () => {
    expect(pendingStripes(plan, {}).map(({ name }) => name)).toEqual(['a', 'b']);
    expect(pendingStripes(plan, { a2: {} as LevelManifest }).map(({ name }) => name)).toEqual([
        'b',
    ]);
    expect(pendingStripes({ status: 'capped', count: 300 }, {})).toEqual([]);
});
