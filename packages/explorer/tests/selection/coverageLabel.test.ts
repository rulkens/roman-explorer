import { describe, expect, it } from 'vitest';
import { coverageLabel } from '../../src/utils/selection/coverageLabel';

describe('coverageLabel', () => {
    it('carries the count only for a filter on some skycells', () => {
        expect(coverageLabel('F146', 4, 9)).toBe('F146·4');
        expect(coverageLabel('F146', 9, 9)).toBe('F146');
        expect(coverageLabel('F146', 8, 9)).toBe('F146·8');
    });
});
