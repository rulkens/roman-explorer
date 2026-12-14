import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ColourStep';
import { describe, expect, it } from 'vitest';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { layerColours } from '../../src/utils/color/layerColours';

const FILTERS = ['F062', 'F087', 'F106', 'F129', 'F158', 'F184', 'F213', 'F146'];

// A seeded LCG: the property runs over the same "random" cases every time.
function lcg(seed: number): () => number {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) % 2 ** 32;
        return s / 2 ** 32;
    };
}

const HUES: ColourStep = { kind: 'colour', mode: 'hues' };

describe('layerColours', () => {
    it("an entry's colour wins under hues", () => {
        const random = lcg(7);
        const colour = (): Vec3 => [random(), random(), random()];
        for (let run = 0; run < 200; run++) {
            const mix: MixLayer[] = FILTERS.filter(() => random() < 0.5).map((filter) =>
                random() < 0.5 ? { filter, color: colour() } : { filter },
            );
            const out = layerColours(HUES, mix, null);
            for (const layer of mix)
                if (layer.color) expect(out[layer.filter]).toEqual(layer.color);
        }
    });

    it('an uncoloured entry takes the spread hue, coloured entries counted in the spread', () => {
        const mix: MixLayer[] = [
            { filter: 'F062' },
            { filter: 'F158', color: [0, 1, 0] },
            { filter: 'F213' },
        ];
        expect(layerColours(HUES, mix, null)).toEqual({
            F062: [0, 0, 1],
            F158: [0, 1, 0],
            F213: [1, 0, 0],
        });
    });

    it('colormap ignores entry colours', () => {
        const mix: MixLayer[] = [{ filter: 'F106', color: [1, 0, 0] }, { filter: 'F158' }];
        const out = layerColours({ kind: 'colour', mode: 'colormap', map: 'afmhot' }, mix, null);
        expect(out).toEqual({ F106: [1, 1, 1], F158: [1, 1, 1] });
    });

    it('hues over one filter is white', () => {
        expect(layerColours(HUES, [{ filter: 'F158' }], null)).toEqual({ F158: [1, 1, 1] });
    });

    it('the luminance filter takes no hue, even with a colour', () => {
        const mix: MixLayer[] = [
            { filter: 'F062' },
            { filter: 'F146', color: [0, 1, 0] },
            { filter: 'F213' },
        ];
        expect(layerColours(HUES, mix, 'F146')).toEqual({
            F062: [0, 0, 1],
            F213: [1, 0, 0],
        });
    });
});
