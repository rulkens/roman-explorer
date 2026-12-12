import { expect, test } from 'vitest';
import type { MosaicPlan } from '../../src/@types/mosaic/MosaicPlan';
import { mosaicSignature } from '../../src/utils/mosaic/mosaicSignature';

const tile = (name: string, r: string | null): MosaicPlan & { status: 'ok' } => ({
    status: 'ok',
    tiles: [{ name, corners: [], urls: [r, null, null] }],
});

test('mosaicSignature changes with a tile or its channel files, not with the plan object', () => {
    expect(mosaicSignature(tile('a', 'u1'))).toBe(mosaicSignature(tile('a', 'u1')));
    expect(mosaicSignature(tile('a', 'u1'))).not.toBe(mosaicSignature(tile('a', 'u2')));
    expect(mosaicSignature(tile('a', 'u1'))).not.toBe(mosaicSignature(tile('b', 'u1')));
});

test('mosaicSignature is empty for no tiles and distinct per capped count', () => {
    expect(mosaicSignature({ status: 'ok', tiles: [] })).toBe('');
    expect(mosaicSignature({ status: 'capped', count: 65 })).not.toBe(
        mosaicSignature({ status: 'capped', count: 66 }),
    );
});
