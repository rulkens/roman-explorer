import { describe, expect, it } from 'vitest';
import { resolveRgb } from '../../src/utils/color/resolveRgb';
import { coverageOf } from '../selection/areaPanel.helpers';

describe('resolveRgb', () => {
    it('keeps an override present in the area and falls back for one that is not', () => {
        expect(resolveRgb(coverageOf('F106', 'F129', 'F158'), { r: 'F213', g: 'F106' })).toEqual({
            r: 'F158',
            g: 'F106',
            b: 'F106',
        });
    });
});
