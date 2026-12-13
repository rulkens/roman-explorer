import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { describe, expect, it } from 'vitest';
import type { FilterCoverage } from '../../src/@types/selection/FilterCoverage';
import { mixAfterPick } from '../../src/utils/color/mixAfterPick';

describe('mixAfterPick', () => {
    it('auto adds a filter in wavelength order', () => {
        expect(mixAfterPick([{ filter: 'F106' }, { filter: 'F158' }], [], 'F129', 'auto')).toEqual([
            { filter: 'F106' },
            { filter: 'F129' },
            { filter: 'F158' },
        ]);
    });
    it("a colour sets that filter's colour, or adds it with that colour", () => {
        expect(
            mixAfterPick(
                [{ filter: 'F106' }, { filter: 'F129', color: [1, 0, 0] }],
                [],
                'F106',
                [0, 1, 1],
            ),
        ).toEqual([
            { filter: 'F106', color: [0, 1, 1] },
            { filter: 'F129', color: [1, 0, 0] },
        ]);
        expect(mixAfterPick([{ filter: 'F106' }], [], 'F213', [1, 0, 1])).toEqual([
            { filter: 'F106' },
            { filter: 'F213', color: [1, 0, 1] },
        ]);
    });
    it('auto clears a colour', () => {
        const [layer] = mixAfterPick([{ filter: 'F129', color: [1, 0, 0] }], [], 'F129', 'auto')!;
        expect(layer).toEqual({ filter: 'F129' });
        expect('color' in layer).toBe(false);
    });
    it('off removes; removing the last leaves an empty mix', () => {
        expect(mixAfterPick([{ filter: 'F106' }, { filter: 'F158' }], [], 'F158', 'off')).toEqual([
            { filter: 'F106' },
        ]);
        const wide = ['F106', 'F129', 'F158'].map((filter) => ({ filter }) as FilterCoverage);
        expect(mixAfterPick([{ filter: 'F106' }], wide, 'F106', 'off')).toEqual([]);
        expect(mixAfterPick([{ filter: 'F106' }], [], 'F213', 'off')).toEqual([{ filter: 'F106' }]);
    });
    it('a null mix is the area default; a pick that lands back on it stays null', () => {
        const coverage = ['F106', 'F129', 'F158', 'F213'].map(
            (filter) => ({ filter }) as FilterCoverage,
        );
        expect(mixAfterPick(null, coverage, 'F158', 'auto')).toBeNull();
        expect(mixAfterPick(null, coverage, 'F158', [1, 0, 0])).toEqual([
            { filter: 'F106' },
            { filter: 'F129' },
            { filter: 'F158', color: [1, 0, 0] },
        ]);
        expect(mixAfterPick(null, coverage, 'F213', 'auto')).toHaveLength(4);
    });
    it('Off then Auto on the same band lands back on the default, which is null', () => {
        const coverage = ['F106', 'F129', 'F158'].map((filter) => ({ filter }) as FilterCoverage);
        const off = mixAfterPick(null, coverage, 'F106', 'off');
        expect(off).toEqual([{ filter: 'F129' }, { filter: 'F158' }]);
        expect(mixAfterPick(off, coverage, 'F106', 'auto')).toBeNull();
    });
    it('a coloured mix equal in filters to the default never becomes null', () => {
        const coverage = ['F106', 'F129', 'F158'].map((filter) => ({ filter }) as FilterCoverage);
        const fixed: MixLayer[] = [
            { filter: 'F106', color: [1, 0, 0] },
            { filter: 'F129' },
            { filter: 'F158' },
        ];
        expect(mixAfterPick(fixed, coverage, 'F129', 'auto')).toEqual(fixed);
    });
});
