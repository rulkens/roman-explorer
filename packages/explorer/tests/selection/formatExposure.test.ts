import { describe, expect, it } from 'vitest';
import { formatExposure } from '../../src/utils/selection/formatExposure';

describe('formatExposure', () => {
    it('writes seconds under 1000 as whole seconds', () => {
        expect(formatExposure(66.41)).toBe('66 s');
    });
    it('writes longer exposures as ks with one decimal', () => {
        expect(formatExposure(1600)).toBe('1.6 ks');
    });
    it('rolls 999.6 up to ks', () => {
        expect(formatExposure(999.6)).toBe('1.0 ks');
    });
});
