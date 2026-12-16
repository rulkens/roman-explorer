import { expect, test } from 'vitest';
import type { MosaicPlan } from '../../src/@types/mosaic/MosaicPlan';
import { mosaicSignature } from '../../src/utils/mosaic/mosaicSignature';

const tile = (
    name: string,
    program: number,
    fileSetName: string,
    toBuild: string[] = [],
): MosaicPlan => ({
    status: 'ok',
    coldBuildLevel: 0,
    tiles: [{ name, corners: [], layers: [{ filter: 'F158', coadd: { program, fileSetName } }] }],
    striped: [],
    toBuild,
});

test('mosaicSignature changes with a tile or its layer coadds, not with the plan object', () => {
    expect(mosaicSignature(tile('a', 1, 'f1'))).toBe(mosaicSignature(tile('a', 1, 'f1')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('a', 1, 'f2')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('a', 2, 'f1')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('b', 1, 'f1')));
});

test('mosaicSignature is empty for no tiles and distinct per capped count', () => {
    expect(
        mosaicSignature({ status: 'ok', coldBuildLevel: 0, tiles: [], striped: [], toBuild: [] }),
    ).toBe('');
    expect(mosaicSignature({ status: 'capped', count: 65 })).not.toBe(
        mosaicSignature({ status: 'capped', count: 66 }),
    );
});

test('a plan signs which pairs it has to build', () => {
    // A reseed that previews the pair changes only what the plan has to build.
    expect(mosaicSignature(tile('a', 1, 'f1', ['f1']))).not.toBe(
        mosaicSignature(tile('a', 1, 'f1')),
    );
});
