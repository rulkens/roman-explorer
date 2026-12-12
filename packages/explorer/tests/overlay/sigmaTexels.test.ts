import { describe, expect, it } from 'vitest';
import type { SigmaGrid } from '@roman-explorer/data/@types/levels/SigmaGrid';
import { sigmaTexels } from '../../src/services/mosaicOverlay/utils/sigmaTexels';

describe('sigmaTexels', () => {
    it('maps null to NaN', () => {
        const grid: SigmaGrid = {
            cells: 2,
            levels: [
                [9, 9, 9, 9],
                [0.5, null, 0.25, 0.125],
            ],
        };
        const texels = sigmaTexels(grid, 1);
        expect(Number.isNaN(texels[1])).toBe(true);
        expect([texels[0], texels[2], texels[3]]).toEqual([0.5, 0.25, 0.125]);
    });
});
