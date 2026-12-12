import { describe, expect, it } from 'vitest';
import { mixAfterPick } from '../../src/utils/color/mixAfterPick';

describe('mixAfterPick', () => {
    it('auto adds a filter in wavelength order', () => {
        expect(mixAfterPick([{ filter: 'F106' }, { filter: 'F158' }], 'F129', 'auto')).toEqual([
            { filter: 'F106' },
            { filter: 'F129' },
            { filter: 'F158' },
        ]);
    });
    it("a colour sets that filter's colour, or adds it with that colour", () => {
        expect(
            mixAfterPick(
                [{ filter: 'F106' }, { filter: 'F129', color: [1, 0, 0] }],
                'F106',
                [0, 1, 1],
            ),
        ).toEqual([
            { filter: 'F106', color: [0, 1, 1] },
            { filter: 'F129', color: [1, 0, 0] },
        ]);
        expect(mixAfterPick([{ filter: 'F106' }], 'F213', [1, 0, 1])).toEqual([
            { filter: 'F106' },
            { filter: 'F213', color: [1, 0, 1] },
        ]);
    });
    it('auto clears a colour', () => {
        const [layer] = mixAfterPick([{ filter: 'F129', color: [1, 0, 0] }], 'F129', 'auto');
        expect(layer).toEqual({ filter: 'F129' });
        expect('color' in layer).toBe(false);
    });
    it('off removes; removing the last leaves an empty mix', () => {
        expect(mixAfterPick([{ filter: 'F106' }, { filter: 'F158' }], 'F158', 'off')).toEqual([
            { filter: 'F106' },
        ]);
        expect(mixAfterPick([{ filter: 'F106' }], 'F106', 'off')).toEqual([]);
        expect(mixAfterPick([{ filter: 'F106' }], 'F213', 'off')).toEqual([{ filter: 'F106' }]);
    });
});
