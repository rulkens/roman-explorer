import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LookStep';
import { describe, expect, it } from 'vitest';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { applyLook } from '../../src/utils/display/applyLook';
import { mosaicDisplay } from '../../src/utils/display/mosaicDisplay';

// The fields the expectations read are pinned, so retuning a preset cannot move them; local contrast at its identity.
const drawn = mosaicDisplay(
    PROCESSING_RECIPE_INITIAL_STATE.current,
    [{ filter: 'F158' }],
    {},
    {},
    {},
    {},
);
const row = {
    ...drawn,
    gain: 1,
    stretch: { ...drawn.stretch, soften: 'noise' as const, noiseSigmas: 20, softness: 0.15 },
    localContrast: { ...drawn.localContrast, compress: 0, detail: 1 },
};
const NEUTRAL: Omit<LookStep, 'kind'> = {
    brightness: 0,
    contrast: 0,
    colour: 0,
    background: 0,
    stars: 0,
    nebula: 0,
};

/** Dotted paths of the leaves that differ between two rows. */
function changed(a: unknown, b: unknown, path = ''): string[] {
    if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null)
        return Object.is(a, b) ? [] : [path];
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].flatMap((key) =>
        changed(
            (a as Record<string, unknown>)[key],
            (b as Record<string, unknown>)[key],
            path ? `${path}.${key}` : key,
        ),
    );
}

describe('applyLook', () => {
    it('all-zero trims return the display row unchanged', () => {
        expect(applyLook(row, NEUTRAL)).toBe(row);
    });

    it('each macro moves only its own fields', () => {
        const moves = {
            brightness: ['gain'],
            contrast: ['tone.contrast'],
            colour: ['saturation.saturation'],
            background: ['stretch.black'],
            stars: ['stretch.noiseSigmas'],
            nebula: ['localContrast.compress', 'localContrast.detail'],
        };
        for (const [key, fields] of Object.entries(moves)) {
            const trimmed = applyLook(row, { ...NEUTRAL, [key]: 0.5 });
            expect(changed(row, trimmed).sort(), key).toEqual(fields);
        }
    });

    it('brightness 1 multiplies gain by 2^1.5', () => {
        expect(applyLook(row, { ...NEUTRAL, brightness: 1 }).gain).toBeCloseTo(2.8284271, 6);
    });

    it('stars 1 under noise softening halves noiseSigmas and leaves softness', () => {
        const { stretch } = applyLook(row, { ...NEUTRAL, stars: 1 });
        expect(stretch.noiseSigmas).toBe(10);
        expect(stretch.softness).toBe(0.15);
    });

    it('nebula 1 over an off local contrast step gives detail 2^0.6 and compress 0.3', () => {
        const { localContrast } = applyLook(row, { ...NEUTRAL, nebula: 1 });
        expect(localContrast.detail).toBeCloseTo(1.5157166, 6);
        expect(localContrast.compress).toBeCloseTo(0.3, 9);
    });
});
