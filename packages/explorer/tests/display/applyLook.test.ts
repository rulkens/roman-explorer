import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/quick/LookStep';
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
// One layer with a pooled σ0 and one balance anchor, so the background trim has a black to move.
const row = {
    ...drawn,
    layers: drawn.layers.map((layer) => ({ ...layer, sigmas: [0.02] })),
    balance: [{ group: 0, luminance: 0, p50: 1, low: 0.9, spread: 2, sigma: 0.02 }],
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
        expect(applyLook(row, NEUTRAL)).toEqual(row);
    });

    it('each macro moves only its own fields', () => {
        const moves = {
            brightness: ['stretch.exposure'],
            contrast: ['tone.contrast'],
            colour: ['saturation.saturation'],
            background: ['balance.0.low', 'layers.0.sky'],
            stars: ['stretch.noiseSigmas'],
            nebula: ['localContrast.compress', 'localContrast.detail'],
        };
        for (const [key, fields] of Object.entries(moves)) {
            const trimmed = applyLook(row, { ...NEUTRAL, [key]: 0.5 });
            expect(changed(row, trimmed).sort(), key).toEqual(fields);
        }
    });

    it('a positive trim brightens, lowers the knee and raises detail; a negative one the reverse', () => {
        const at = (key: string, v: number) => applyLook(row, { ...NEUTRAL, [key]: v });
        expect(at('brightness', 1).stretch.exposure).toBeGreaterThan(row.stretch.exposure);
        expect(at('brightness', -1).stretch.exposure).toBeLessThan(row.stretch.exposure);
        expect(at('stars', 1).stretch.noiseSigmas).toBeLessThan(row.stretch.noiseSigmas);
        expect(at('stars', -1).stretch.noiseSigmas).toBeGreaterThan(row.stretch.noiseSigmas);
        expect(at('nebula', 1).localContrast.detail).toBeGreaterThan(row.localContrast.detail);
        expect(at('nebula', -1).localContrast.detail).toBeLessThan(row.localContrast.detail);
    });
});
