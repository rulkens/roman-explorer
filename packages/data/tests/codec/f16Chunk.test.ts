import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { decodeF16Chunk } from '../../src/utils/codec/decodeF16Chunk';
import { decodeF32Chunk } from '../../src/utils/codec/decodeF32Chunk';
import { encodeF16Chunk } from '../../src/utils/codec/encodeF16Chunk';

const valuesOf = (bits: Uint16Array) => new Float16Array(bits.buffer, bits.byteOffset, bits.length);

test('an f16 chunk keeps NaN, +Inf and −Inf; a finite value above 65504 reads +Inf', () => {
    const data = new Float32Array([NaN, Infinity, -Infinity, 65504, 65505, 1e6, -1e6, 0.1]);
    const bytes = encodeF16Chunk({ width: 4, height: 2, gutter: 1, data });
    const { width, height, gutter, bits } = decodeF16Chunk(bytes.buffer as ArrayBuffer);

    expect([width, height, gutter]).toEqual([4, 2, 1]);
    expect(String.fromCharCode(...bytes.subarray(0, 4))).toBe('RXH1');
    expect(bits.buffer).toBe(bytes.buffer);
    // NaN: all-ones exponent, non-zero mantissa. 0.1 → 0x2E66 = 1.6 × 2⁻⁴ rounded to 10 bits.
    expect(bits[0] & 0x7c00).toBe(0x7c00);
    expect(bits[0] & 0x03ff).not.toBe(0);
    expect(Array.from(bits.subarray(1))).toEqual([
        0x7c00, 0xfc00, 0x7bff, 0x7c00, 0x7c00, 0xfc00, 0x2e66,
    ]);
});

test('decodeF16Chunk throws on RXL1 bytes', () => {
    const fixture = readFileSync(
        new URL('../fixtures/levels/abell3128-f213-L5.rxl1', import.meta.url),
    );
    expect(() => decodeF16Chunk(new Uint8Array(fixture).buffer)).toThrow(/magic/);
});

/**
 * Abell 3128 F213 level 5 (`r01061_p_v01001001003001_054m53x61y63_f213`, 152 × 152 with its gutter), copied
 * from the v3 cache: the measured worst case, a bright sky (1.09 MJy/sr) under a low σ. Both σ are the v3
 * manifests' (spec, Manifest v4): F213's level-0 cells pooled over program 1061's five coadds, and the median of
 * this coadd's level-5 cells. Kept as constants: this one chunk cannot reproduce the whole-coadd median
 * (robustSigma over it reads 0.0072, galaxies included), and that would loosen the 0.25σ guard 2.6×.
 */
const POOLED_LEVEL0_SIGMA = 0.014;
const LEVEL5_SIGMA = 0.0027;

test('f16 error at the sky stays under 0.05σ on a real chunk', () => {
    const fixture = readFileSync(
        new URL('../fixtures/levels/abell3128-f213-L5.rxl1', import.meta.url),
    );
    const chunk = decodeF32Chunk(new Uint8Array(fixture).buffer);
    const decoded = valuesOf(decodeF16Chunk(encodeF16Chunk(chunk).buffer as ArrayBuffer).bits);
    const finite = chunk.data.filter(Number.isFinite).sort();
    const sky = (finite[(finite.length >> 1) - 1] + finite[finite.length >> 1]) / 2;

    let worst = 0;
    let count = 0;
    chunk.data.forEach((v, i) => {
        if (!(Math.abs(v - sky) < 3 * LEVEL5_SIGMA)) return;
        worst = Math.max(worst, Math.abs(decoded[i] - v));
        count++;
    });
    expect(count).toBeGreaterThan(10_000);
    expect(worst / POOLED_LEVEL0_SIGMA).toBeLessThan(0.05);
    expect(worst / LEVEL5_SIGMA).toBeLessThan(0.25);
});
