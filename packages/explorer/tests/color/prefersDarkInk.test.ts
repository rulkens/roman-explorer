import { describe, expect, it } from 'vitest';
import { prefersDarkInk } from '../../src/utils/color/prefersDarkInk';

describe('prefersDarkInk', () => {
    it('takes dark ink on white, the one-filter mix', () => {
        expect(prefersDarkInk([1, 1, 1])).toBe(true);
    });

    it('takes light ink on pure blue (luminance 0.072)', () => {
        expect(prefersDarkInk([0, 0, 1])).toBe(false);
    });

    it('takes dark ink on pure red (luminance 0.213)', () => {
        expect(prefersDarkInk([1, 0, 0])).toBe(true);
    });

    it('linearises sRGB: a 0.2 green lifts blue only to luminance 0.096', () => {
        expect(prefersDarkInk([0, 0.2, 1])).toBe(false);
    });
});
