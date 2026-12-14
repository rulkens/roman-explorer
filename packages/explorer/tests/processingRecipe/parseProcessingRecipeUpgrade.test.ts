import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { describe, expect, it } from 'vitest';
import { parseProcessingRecipe } from '../../src/utils/processingRecipe/parseProcessingRecipe';

const file = (steps: unknown[], version: unknown) => ({
    version,
    id: 'x',
    name: 'X',
    updatedAt: '2026-12-12T00:00:00.000Z',
    steps,
});
const mixOf = (out: ProcessingRecipe | unknown[]) => (out as ProcessingRecipe).mix;

describe('parseProcessingRecipe upgrading version 1', () => {
    it('a version 1 fixed processing recipe becomes a mix of its colours and its luminance filter', () => {
        const fixed = {
            kind: 'colour',
            mode: 'fixed',
            colours: { F158: [1, 0, 0], F062: [0, 0, 1] },
        };
        const luminance = { kind: 'luminance', filter: 'F146', amount: 1 };
        const out = parseProcessingRecipe(
            file([fixed, { kind: 'combine', mode: 'screen' }, luminance], 1),
        );
        expect(out).toMatchObject({ version: 2 });
        expect(mixOf(out)).toEqual([
            { filter: 'F062', color: [0, 0, 1] },
            { filter: 'F146' },
            { filter: 'F158', color: [1, 0, 0] },
        ]);
        const colour = (out as ProcessingRecipe).steps.find((s) => s.kind === 'colour');
        expect(colour).toEqual({ kind: 'colour', mode: 'hues', enabled: true });
    });

    it('a version 1 spread or colour-map processing recipe leaves the mix to the area', () => {
        const spread = parseProcessingRecipe(file([{ kind: 'colour', mode: 'spread' }], 1));
        expect(mixOf(spread)).toBeNull();
        expect((spread as ProcessingRecipe).steps.find((s) => s.kind === 'colour')).toEqual({
            kind: 'colour',
            mode: 'hues',
            enabled: true,
        });
        const map = { kind: 'colour', mode: 'colormap', map: 'grey' };
        const colormap = parseProcessingRecipe(file([map, { kind: 'combine', mode: 'add' }], 1));
        expect(mixOf(colormap)).toBeNull();
        expect((colormap as ProcessingRecipe).steps.find((s) => s.kind === 'colour')).toEqual({
            ...map,
            enabled: true,
        });
    });
});
