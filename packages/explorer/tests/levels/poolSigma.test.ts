import { describe, expect, it } from 'vitest';
import { poolSigma } from '../../src/utils/levels/poolSigma';
import { sigmaMedians } from '../../src/utils/levels/sigmaMedians';

describe('poolSigma and sigmaMedians', () => {
    it('pools every coadd’s finite cells per level and takes their median', () => {
        const first = poolSigma([], {
            cells: 2,
            levels: [
                [1, 4, null, 2],
                [null, null, null, null],
            ],
        });
        const both = poolSigma(first, {
            cells: 2,
            levels: [
                [3, null, 5, 6],
                [8, null, null, null],
            ],
        });
        expect(both).toEqual([[1, 4, 2, 3, 5, 6], [8]]);
        // Level 0: sorted 1 2 3 4 5 6, middle two 3 and 4.
        expect(sigmaMedians(both)).toEqual([3.5, 8]);
    });

    it('a level no coadd has a σ for is NaN', () => {
        expect(sigmaMedians([[2], []])).toEqual([2, NaN]);
    });
});
