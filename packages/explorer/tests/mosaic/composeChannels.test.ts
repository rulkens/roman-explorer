import { describe, expect, it } from 'vitest';
import type { RgbaImage } from '../../src/@types/mosaic/RgbaImage';
import { composeChannels } from '../../src/utils/mosaic/composeChannels';

// A 2x2 preview whose red bytes are `reds`; the other channels differ so a wrong read shows.
const preview = (reds: number[], alpha = 255): RgbaImage => ({
    width: 2,
    height: 2,
    data: Uint8ClampedArray.from(reds.flatMap((v) => [v, 7, 9, alpha])),
});
const r = preview([10, 20, 30, 40]);
const g = preview([50, 60, 70, 80]);
const b = preview([90, 100, 110, 120]);

describe('composeChannels', () => {
    it('takes red from the R preview, green from the G, blue from the B', () => {
        const out = composeChannels(r, g, b);
        expect([...out.data.slice(0, 4)]).toEqual([10, 50, 90, 255]);
        expect([...out.data.slice(12, 16)]).toEqual([40, 80, 120, 255]);
        expect([out.width, out.height]).toEqual([2, 2]);
    });

    it('leaves a missing channel black', () => {
        const out = composeChannels(r, null, b);
        for (let i = 1; i < out.data.length; i += 4) expect(out.data[i]).toBe(0);
        expect(out.data[0]).toBe(10);
    });

    it('is transparent where every preview is transparent', () => {
        const out = composeChannels(
            preview([1, 2, 3, 4], 0),
            preview([1, 2, 3, 4], 0),
            preview([1, 2, 3, 4], 0),
        );
        for (let i = 3; i < out.data.length; i += 4) expect(out.data[i]).toBe(0);
    });
});
