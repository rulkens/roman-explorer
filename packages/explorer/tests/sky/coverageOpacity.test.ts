import { expect, test } from 'vitest';
import { coverageOpacity } from '../../src/utils/sky/coverageOpacity';
import {
    COVERAGE_GONE_RADIUS_DEG,
    OUTLINE_MAX_RADIUS_DEG,
} from '../../src/utils/sky/sky.constants';

test('coverageOpacity is full above the outline threshold, loaded or not', () => {
    expect(coverageOpacity(OUTLINE_MAX_RADIUS_DEG + 1, true)).toBe(1);
    expect(coverageOpacity(OUTLINE_MAX_RADIUS_DEG + 1, false)).toBe(1);
});

test('coverageOpacity stays full until the view is loaded', () => {
    expect(coverageOpacity(OUTLINE_MAX_RADIUS_DEG, false)).toBe(1);
    expect(coverageOpacity(COVERAGE_GONE_RADIUS_DEG, false)).toBe(1);
});

test('coverageOpacity fades linearly once loaded: full at the threshold, gone at half of it', () => {
    expect(coverageOpacity(OUTLINE_MAX_RADIUS_DEG, true)).toBe(1);
    expect(coverageOpacity(COVERAGE_GONE_RADIUS_DEG, true)).toBe(0);
    const halfway = (OUTLINE_MAX_RADIUS_DEG + COVERAGE_GONE_RADIUS_DEG) / 2;
    expect(coverageOpacity(halfway, true)).toBeCloseTo(0.5, 10);
});

test('coverageOpacity clamps below the gone radius', () => {
    expect(coverageOpacity(0.01, true)).toBe(0);
});
