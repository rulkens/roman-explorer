import { describe, expect, it } from 'vitest';
import { coreRect } from '../../src/utils/levels/coreRect';

describe('coreRect', () => {
    it('places a level-1 chunk on the 2400 px core of a 4800 px coadd', () => {
        // Level 1: 4 chunks of 600 px a side; chunk (1, 3) spans x 600-1200, y 1800-2400.
        expect(coreRect({ fileSetName: 'c', level: 1, cx: 1, cy: 3 }, 4800, 600)).toEqual([
            0.25, 0.75, 0.25, 0.25,
        ]);
    });

    it('gives the narrower last chunk its own width', () => {
        // 1000 px core in 600 px chunks: 600 + 400, so chunk 1 starts at 0.6 and is 0.4 wide.
        expect(coreRect({ fileSetName: 'c', level: 0, cx: 1, cy: 0 }, 1000, 600)).toEqual([
            0.6, 0, 0.4, 0.6,
        ]);
    });
});
