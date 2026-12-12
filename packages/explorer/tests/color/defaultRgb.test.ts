import { describe, expect, it } from 'vitest';
import { defaultRgb } from '../../src/utils/color/defaultRgb';
import { coverageOf } from '../selection/areaPanel.helpers';

describe('defaultRgb', () => {
    it('prefers F158/F129/F106 when all three are present', () => {
        expect(defaultRgb(coverageOf('F062', 'F106', 'F129', 'F158', 'F213'))).toEqual({
            r: 'F158',
            g: 'F129',
            b: 'F106',
        });
    });
    it('spreads across the present filters otherwise', () => {
        expect(defaultRgb(coverageOf('F062', 'F106', 'F158', 'F213'))).toEqual({
            r: 'F213',
            g: 'F158',
            b: 'F062',
        });
    });
    it('gives one filter to every channel when only one is present', () => {
        expect(defaultRgb(coverageOf('F106'))).toEqual({ r: 'F106', g: 'F106', b: 'F106' });
    });
});
