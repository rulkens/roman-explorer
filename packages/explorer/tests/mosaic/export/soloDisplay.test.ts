import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../../src/@types/mosaic/display/MosaicDisplay';
import { soloDisplay } from '../../../src/utils/mosaic/export/soloDisplay';

// Two colour groups with every colour and finish field off its identity, so a kept one shows.
const display: MosaicDisplay = {
    layers: [
        {
            filter: 'F062',
            group: 0,
            luminance: 0.4,
            sky: 0.2,
            spread: 1.1,
            gain: 1.5,
            measured: true,
            sigmas: [0.02, 0.01],
        },
        {
            filter: 'F158',
            group: 1,
            luminance: 0.6,
            sky: 0.36,
            spread: 1.6,
            gain: 2,
            measured: true,
            sigmas: [0.016, 0.008],
        },
    ],
    groupWeights: [
        [0.2, 0.4, 0.9],
        [0.9, 0.3, 0.1],
    ],
    stretch: {
        curve: 'asinh',
        black: 0.1,
        white: 0.9,
        softness: 0.05,
        soften: 'noise',
        noiseSigmas: 3,
    },
    combine: 'lupton',
    colormap: 'afmhot',
    offsets: { r_f062: 0.01, r_f158: 0.02 },
    planes: { F158: { centre: [1, 0, 0], coefficients: [0.01, -0.02, 0.03] } },
    fade: 2,
    gain: 1.5,
    luminance: 0.7,
    tone: { contrast: 1.3, curve: [0, 0.3, 0.55, 0.8, 1], tangents: [1.2, 1.1, 1, 0.9, 0.8] },
    saturation: { saturation: 1.4, vibrance: 0.2 },
    localContrast: { radius: 30, compress: 0.5, knee: 0.3, detail: 1.5 },
    chroma: { radius: 3, fade: 0.5 },
    balance: [
        { group: 0, luminance: 0.4, p50: 0.2, low: 0.1, spread: 1.1, sigma: 0.02 },
        { group: 1, luminance: 0.6, p50: 0.36, low: 0.2, spread: 1.6, sigma: 0.016 },
    ],
};

describe('soloDisplay', () => {
    it("soloDisplay keeps the filter's input fields", () => {
        const solo = soloDisplay(display, 'F158');
        expect(solo.stretch).toEqual(display.stretch);
        expect(solo.combine).toBe('lupton');
        expect(solo.offsets).toEqual(display.offsets);
        expect(solo.planes).toEqual(display.planes);
        expect(solo.fade).toBe(2);
        expect(solo.layers[0]).toMatchObject({
            sky: 0.36,
            spread: 1.6,
            gain: 2,
            sigmas: [0.016, 0.008],
            measured: true,
        });
    });

    it('soloDisplay is one white group with the finish at identity', () => {
        const solo = soloDisplay(display, 'F158');
        expect(solo.layers).toHaveLength(1);
        expect(solo.layers[0]).toMatchObject({ filter: 'F158', group: 0, luminance: 0 });
        expect(solo.groupWeights).toEqual([[1, 1, 1]]);
        expect(solo.colormap).toBeNull();
        expect(solo.balance).toBeNull();
        expect(solo.gain).toBe(1);
        expect(solo.luminance).toBe(0);
        // A straight curve: knots k / 4, every slope 1.
        expect(solo.tone).toEqual({
            contrast: 1,
            curve: [0, 0.25, 0.5, 0.75, 1],
            tangents: [1, 1, 1, 1, 1],
        });
        expect(solo.saturation).toEqual({ saturation: 1, vibrance: 0 });
        expect(solo.localContrast).toMatchObject({ compress: 0, detail: 1 });
        expect(solo.chroma.radius).toBe(0);
    });

    it('soloDisplay is idempotent', () => {
        const solo = soloDisplay(display, 'F158');
        expect(soloDisplay(solo, 'F158')).toEqual(solo);
    });
});
