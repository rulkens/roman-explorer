import { describe, expect, it } from 'vitest';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { mixColors } from '../../src/utils/color/mixColors';

const colorsOf = (mix: MixLayer[]) => mixColors(mix).map((f) => [...f.color]);

describe('mixColors', () => {
    it('auto layers take their spread hue; a pick keeps its colour and its slot', () => {
        expect(colorsOf([{ filter: 'F106' }, { filter: 'F129' }, { filter: 'F158' }])).toEqual([
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
        ]);
        // F158 stays red: the pick takes F129's slot in the spread, it does not leave it.
        expect(
            mixColors([
                { filter: 'F106' },
                { filter: 'F129', color: [1, 0, 1] },
                { filter: 'F158' },
            ]),
        ).toEqual([
            { filter: 'F106', color: [0, 0, 1] },
            { filter: 'F129', color: [1, 0, 1] },
            { filter: 'F158', color: [1, 0, 0] },
        ]);
        expect(mixColors([])).toEqual([]);
    });
});
