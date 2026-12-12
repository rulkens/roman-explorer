import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../src/@types/mosaic/MosaicDisplay';
import {
    PREVIEW_SKY,
    PREVIEW_SPREAD,
} from '../../src/services/mosaicOverlay/mosaicOverlay.constants';
import { packDisplay } from '../../src/services/mosaicOverlay/utils/packDisplay';

const display: MosaicDisplay = {
    layers: [
        { filter: 'F158', weight: [1, 0.5, 0.25], sky: 0.36, spread: 1.6, gain: 2, measured: true },
        { filter: 'F213', weight: [0, 0, 1], sky: 0.5, spread: 3, gain: 1, measured: false },
    ],
    stretch: { curve: 'log', black: 0.1, white: 0.9, softness: 0.05 },
    combine: 'add',
    colormap: 'grey',
    offsets: { r_f158: 0.02 },
    gain: 1.5,
    opacity: 0.75,
};
const f32 = (values: number[]) => values.map(Math.fround);

// Positions from the WGSL table (overlayShaders.constants), in floats. Layer: anchor 0-2, tileOffset 3,
// weight 4-6, sky 7, spread 8, filterGain 9, preview 10. Display: three u32 words, then black 3 .. opacity 7.
describe('packDisplay', () => {
    it('lays each layer at a 256-byte stride with weight, sky, spread, filterGain', () => {
        const { layers } = packDisplay(display, [
            { anchor: [1, 2, 3], filter: 'F158', fileSetName: 'r_f158' },
            { anchor: [4, 5, 6], filter: 'F213', fileSetName: null },
        ]);
        expect(layers.byteLength).toBe(2 * 256);
        expect(Array.from(layers.subarray(0, 11))).toEqual(
            f32([1, 2, 3, 0.02, 1, 0.5, 0.25, 0.36, 1.6, 2, 0]),
        );
        // A preview draws on MAST's scale: no tile offset, the preview constants for sky and spread.
        expect(Array.from(layers.subarray(64, 75))).toEqual(
            f32([4, 5, 6, 0, 0, 0, 1, PREVIEW_SKY, PREVIEW_SPREAD, 1, 1]),
        );
    });

    it('writes curve, combine and colormap as u32 words before the five floats', () => {
        const { display: row } = packDisplay(display, []);
        expect(row.byteLength).toBe(32);
        expect(Array.from(new Uint32Array(row.buffer, 0, 3))).toEqual([2, 1, 2]);
        expect(Array.from(row.subarray(3))).toEqual(f32([0.1, 0.9, 0.05, 1.5, 0.75]));
    });

    it('keeps a zero spread and black == white from dividing by zero', () => {
        const flat: MosaicDisplay = {
            ...display,
            layers: [{ ...display.layers[0], spread: 0 }],
            stretch: { ...display.stretch, black: 0.4, white: 0.4 },
        };
        const { display: row, layers } = packDisplay(flat, [
            { anchor: [1, 0, 0], filter: 'F158', fileSetName: null },
            { anchor: [1, 0, 0], filter: 'F158', fileSetName: 'r_f158' },
        ]);
        expect(layers[64 + 8]).toBeGreaterThan(0);
        expect(row[4]).toBeGreaterThan(row[3]);
    });
});
