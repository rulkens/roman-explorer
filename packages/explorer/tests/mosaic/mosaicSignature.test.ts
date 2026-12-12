import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { expect, test } from 'vitest';
import type { MosaicPlan } from '../../src/@types/mosaic/MosaicPlan';
import { mosaicSignature } from '../../src/utils/mosaic/mosaicSignature';

const tile = (
    name: string,
    program: number,
    fileSetName: string,
    color: Vec3 = [1, 0, 0],
): MosaicPlan => ({
    status: 'ok',
    tiles: [{ name, corners: [], layers: [{ coadd: { program, fileSetName }, color }] }],
});

test('mosaicSignature changes with a tile or its layer coadds, not with the plan object', () => {
    expect(mosaicSignature(tile('a', 1, 'f1'))).toBe(mosaicSignature(tile('a', 1, 'f1')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('a', 1, 'f2')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('a', 2, 'f1')));
    expect(mosaicSignature(tile('a', 1, 'f1'))).not.toBe(mosaicSignature(tile('b', 1, 'f1')));
});

test('mosaicSignature changes with a layer colour', () => {
    expect(mosaicSignature(tile('a', 1, 'f1', [1, 0, 0]))).not.toBe(
        mosaicSignature(tile('a', 1, 'f1', [0, 1, 0])),
    );
});

test('mosaicSignature is empty for no tiles and distinct per capped count', () => {
    expect(mosaicSignature({ status: 'ok', tiles: [] })).toBe('');
    expect(mosaicSignature({ status: 'capped', count: 65 })).not.toBe(
        mosaicSignature({ status: 'capped', count: 66 }),
    );
});
