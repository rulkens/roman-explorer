import { describe, expect, it } from 'vitest';
import { FILTER_CHART_GEOMETRY } from '../../../src/components/FilterChart/FilterChart.constants';
import { filterHitSpans } from '../../../src/utils/filters/filterHitSpans';
import { IMAGING_FILTERS } from '../../../src/utils/filters/filters.constants';

const { minUm, maxUm, width, minTargetPx } = FILTER_CHART_GEOMETRY;
const spans = filterHitSpans(
    IMAGING_FILTERS.filter((f) => !f.wide),
    minUm,
    maxUm,
);
const span = (id: string) => spans.find((s) => s.filter === id)!;
const owner = (um: number) => spans.find((s) => um >= s.fromUm && um < s.toUm)!.filter;

describe('filterHitSpans', () => {
    it('the F087/F106 overlap splits at the midpoint of their centres', () => {
        expect(span('F087').toUm).toBeCloseTo(0.964, 3);
        expect(span('F106').fromUm).toBeCloseTo(0.964, 3);
    });

    it('a point inside two bands belongs to the nearer centre', () => {
        expect(owner(0.95)).toBe('F087');
        expect(owner(1.7)).toBe('F158');
    });

    it('the outer spans reach the chart edges', () => {
        expect(spans[0].fromUm).toBe(0.45);
        expect(spans[spans.length - 1].toUm).toBe(2.35);
    });

    it('every narrow span is at least the minimum target at the chart width', () => {
        for (const s of spans) {
            expect(((s.toUm - s.fromUm) / (maxUm - minUm)) * width).toBeGreaterThanOrEqual(
                minTargetPx,
            );
        }
    });
});
