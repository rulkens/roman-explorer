import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { describe, expect, it } from 'vitest';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import nasaCarina from '../../src/processingRecipes/presets/nasa-carina.json';
import { layerColours } from '../../src/utils/color/layerColours';
import { layerGroups } from '../../src/utils/display/layerGroups';
import { stepOf } from '../../src/utils/processingRecipe/steps/stepOf';

const CARINA: MixLayer[] = ['F062', 'F087', 'F106', 'F129', 'F158', 'F184', 'F213'].map(
    (filter) => ({ filter }),
);
const colourOf = (processingRecipe: unknown) =>
    stepOf(processingRecipe as ProcessingRecipe, 'colour');
const CARINA_MIX = (nasaCarina as ProcessingRecipe).mix ?? [];

describe('layerGroups', () => {
    it('groups equal colours in mix order', () => {
        const carina = layerGroups(
            layerColours(colourOf(nasaCarina), CARINA_MIX, null),
            CARINA_MIX,
            null,
        );
        expect(carina.groupOf).toEqual({
            F062: 0,
            F087: 0,
            F106: 1,
            F129: 1,
            F158: 2,
            F184: 2,
            F213: 2,
        });
        expect(carina.colours).toEqual([
            [0, 0, 1],
            [0, 1, 0],
            [1, 0, 0],
        ]);

        const five = CARINA.slice(0, 5);
        const spread = layerGroups(
            layerColours({ kind: 'colour', mode: 'hues' }, five, null),
            five,
            null,
        );
        expect(spread.colours).toHaveLength(5);
    });

    it('puts every coloured filter in exactly one group whose colour is its own', () => {
        const mix: MixLayer[] = [...CARINA, { filter: 'F146', color: [0, 1, 0] }];
        const colours = layerColours(colourOf(nasaCarina), mix, null);
        const groups = layerGroups(colours, mix, null);
        for (const [filter, colour] of Object.entries(colours))
            expect(groups.colours[groups.groupOf[filter] as number]).toEqual(colour);
        expect(Object.keys(groups.groupOf).sort()).toEqual(Object.keys(colours).sort());
    });

    it('the luminance filter is a group of its own, whatever colour it is given', () => {
        const mix: MixLayer[] = ['F062', 'F146', 'F213'].map((filter) => ({ filter }));
        const groups = layerGroups(
            { F062: [0, 0, 1], F146: [0, 0, 1], F213: [1, 0, 0] },
            mix,
            'F146',
        );
        expect(groups.groupOf).toEqual({ F062: 0, F146: 'luminance', F213: 1 });
        expect(groups.colours).toEqual([
            [0, 0, 1],
            [1, 0, 0],
        ]);
    });
});
