import { expect, test } from 'vitest';
import type { PlannedTile } from '../../src/@types/mosaic/PlannedTile';
import { planCoadds } from '../../src/utils/mosaic/planCoadds';

const coadd = (fileSetName: string) => ({ program: 1, fileSetName });
const tile = (name: string, names: string[]): PlannedTile => ({
    name,
    corners: [],
    layers: names.map((fileSetName) => ({ filter: 'F158', coadd: coadd(fileSetName) })),
});

test('planCoadds dedupes a coadd two tiles share', () => {
    const tiles = [tile('t0', ['a', 'shared']), tile('t1', ['shared', 'b'])];
    expect(planCoadds({ status: 'ok', finestLevel: 0, tiles, striped: [] })).toEqual([
        coadd('a'),
        coadd('shared'),
        coadd('b'),
    ]);
});
