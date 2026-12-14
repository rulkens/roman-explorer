import { expect, test } from 'vitest';
import { binLevel } from '../../src/utils/levels/binLevel';

const N = NaN;
const I = Infinity;

test('binLevel averages finite values and keeps NaN only for an all-NaN block', () => {
    const data = new Float32Array([1, 3, N, N, 5, 7, N, N, 2, N, 8, 8, N, N, 8, N]);
    const out = binLevel({ width: 4, height: 4, data, mask: new Uint8Array(16) });
    expect([out.width, out.height]).toEqual([2, 2]);
    expect(Array.from(out.data)).toEqual([4, N, 2, 8]);
});

test('binLevel gives +Infinity weight 0: a core stays white only where its block is all core', () => {
    const data = new Float32Array([1, I, I, I, 5, 6, I, I]);
    const out = binLevel({ width: 4, height: 2, data, mask: new Uint8Array(8) });
    expect(Array.from(out.data)).toEqual([4, I]);
});

test('binLevel ORs the mask of each 2×2 block', () => {
    // prettier-ignore
    const mask = new Uint8Array([
        1, 0, 0, 0,
        0, 2, 0, 0,
    ]);
    const out = binLevel({ width: 4, height: 2, data: new Float32Array(8), mask });
    expect(Array.from(out.mask)).toEqual([3, 0]);
});

test('binLevel throws on an odd side', () => {
    expect(() =>
        binLevel({ width: 3, height: 4, data: new Float32Array(12), mask: new Uint8Array(12) }),
    ).toThrow();
});
