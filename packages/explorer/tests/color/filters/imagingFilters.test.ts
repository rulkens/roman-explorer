import { describe, expect, it } from 'vitest';
import type { ImagingFilter } from '../../../src/@types/filters/ImagingFilter';
import { IMAGING_FILTERS } from '../../../src/utils/filters/filters.constants';

const centre = (f: ImagingFilter) => (f.minUm + f.maxUm) / 2;

describe('IMAGING_FILTERS', () => {
    it('filter ids sort lexically in band-centre order', () => {
        const byId = [...IMAGING_FILTERS].sort((a, b) => a.id.localeCompare(b.id)).map((f) => f.id);
        const byCentre = [...IMAGING_FILTERS]
            .sort((a, b) => centre(a) - centre(b))
            .map((f) => f.id);
        expect(byId).toEqual(byCentre);
    });

    it('every filter has minUm below maxUm and a unique id', () => {
        for (const f of IMAGING_FILTERS) expect(f.minUm).toBeLessThan(f.maxUm);
        expect(new Set(IMAGING_FILTERS.map((f) => f.id)).size).toBe(IMAGING_FILTERS.length);
    });
});
