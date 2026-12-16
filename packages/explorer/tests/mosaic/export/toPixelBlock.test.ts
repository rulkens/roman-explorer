import { describe, expect, it } from 'vitest';
import { toPixelBlock } from '../../../src/utils/mosaic/export/toPixelBlock';

describe('toPixelBlock', () => {
    it('toPixelBlock quantises and clamps', () => {
        // Two rgba pixels; alpha (7) is never read.
        const rgb = toPixelBlock(new Float32Array([0, 1, 0.5, 7, -0.2, NaN, 1.3, 7]), [2, 1], 3);
        expect(rgb).toMatchObject({ width: 2, height: 1, channels: 3 });
        expect([...rgb.data]).toEqual([0, 65535, 32768, 0, 0, 65535]);

        // The same six values in r, with g and b at 0.9 (58982 if read).
        const reds = [0, 1, 0.5, -0.2, NaN, 1.3];
        const grey = toPixelBlock(
            new Float32Array(reds.flatMap((r) => [r, 0.9, 0.9, 7])),
            [3, 2],
            1,
        );
        expect([...grey.data]).toEqual([0, 65535, 32768, 0, 0, 65535]);
    });
});
