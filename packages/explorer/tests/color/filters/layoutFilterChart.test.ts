import { describe, expect, it } from 'vitest';
import { FILTER_CHART_GEOMETRY } from '../../../src/components/FilterChart/FilterChart.constants';
import { IMAGING_FILTERS } from '../../../src/utils/filters/filters.constants';
import { layoutFilterChart } from '../../../src/utils/filters/layoutFilterChart';

describe('layoutFilterChart', () => {
    it('neighbouring colour dots, F146 included, keep at least a dot width of space between them', () => {
        const xs = layoutFilterChart(IMAGING_FILTERS, FILTER_CHART_GEOMETRY)
            .map((band) => band.dot.x)
            .sort((a, b) => a - b);
        const diameter = 2 * FILTER_CHART_GEOMETRY.dotRadius;
        for (let i = 1; i < xs.length; i++) {
            expect(xs[i] - xs[i - 1] - diameter).toBeGreaterThanOrEqual(diameter);
        }
    });
});
