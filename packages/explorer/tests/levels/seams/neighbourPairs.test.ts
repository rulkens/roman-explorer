import { describe, expect, it } from 'vitest';
import { neighbourPairs } from '../../../src/utils/seams/neighbourPairs';
import { manifestAt } from './seams.helpers';

describe('neighbourPairs', () => {
    it('finds x and y neighbours and skips other filters and regions', () => {
        const manifests = [
            manifestAt('A', 0, 0),
            manifestAt('B', -4800, 0),
            manifestAt('C', 0, -4800),
            manifestAt('D', -4800, 0, 'F087'),
            manifestAt('E', -4800, 0, 'F158', 11),
        ];
        expect(neighbourPairs(manifests)).toEqual([
            { a: 'A', b: 'B', side: 'xHigh' },
            { a: 'A', b: 'C', side: 'yHigh' },
        ]);
    });
    it('names the low side when the neighbour sits at +4800', () => {
        expect(neighbourPairs([manifestAt('A', 0, 0), manifestAt('B', 4800, 0)])).toEqual([
            { a: 'A', b: 'B', side: 'xLow' },
        ]);
    });
});
