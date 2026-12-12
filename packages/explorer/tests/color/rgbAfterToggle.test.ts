import { describe, expect, it } from 'vitest';
import { rgbAfterToggle } from '../../src/utils/color/rgbAfterToggle';

describe('rgbAfterToggle', () => {
    it('adding a filter to the default mix spreads R/G/B over all four', () => {
        // F129 drops out: three channels cannot show four filters.
        expect(rgbAfterToggle({ r: 'F158', g: 'F129', b: 'F106' }, 'F213')).toEqual({
            r: 'F213',
            g: 'F158',
            b: 'F106',
        });
    });

    it('removing the middle filter leaves two', () => {
        expect(rgbAfterToggle({ r: 'F158', g: 'F129', b: 'F106' }, 'F129')).toEqual({
            r: 'F158',
            g: 'F158',
            b: 'F106',
        });
    });

    it('removing the only filter returns null', () => {
        expect(rgbAfterToggle({ r: 'F106', g: 'F106', b: 'F106' }, 'F106')).toBeNull();
    });

    it('adding to a one-filter mix gives two filters', () => {
        expect(rgbAfterToggle({ r: 'F106', g: 'F106', b: 'F106' }, 'F062')).toEqual({
            r: 'F106',
            g: 'F106',
            b: 'F062',
        });
    });
});
