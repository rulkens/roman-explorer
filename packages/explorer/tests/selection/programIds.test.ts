import { describe, expect, it } from 'vitest';
import { programIds } from '../../src/utils/selection/programIds';
import { cell } from './areaPanel.helpers';

describe('programIds', () => {
    it('lists each program once, ascending', () => {
        expect(programIds([cell('A', {}, [7, 3]), cell('B', {}, [3])])).toEqual([3, 7]);
    });
});
