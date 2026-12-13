import { describe, expect, it } from 'vitest';
import { cssRgb } from '../../src/utils/color/css/cssRgb';

describe('cssRgb', () => {
    it('scales and rounds each channel', () => {
        expect(cssRgb([1, 0.5, 0])).toBe('rgb(255 128 0)');
    });
});
