import { describe, expect, it } from 'vitest';
import { filterCountColor } from '../../src/utils/skycells/filterCountColor';
import { MAX_FILTER_COUNT } from '../../src/utils/skycells/skycells.constants';

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('filterCountColor', () => {
    it('gets brighter with every extra filter', () => {
        const colors = Array.from({ length: MAX_FILTER_COUNT }, (_, i) => i + 1).map(
            filterCountColor,
        );
        expect(new Set(colors).size).toBe(MAX_FILTER_COUNT);
        const lums = colors.map(luminance);
        lums.slice(1).forEach((l, i) => expect(l).toBeGreaterThan(lums[i]));
    });
});
