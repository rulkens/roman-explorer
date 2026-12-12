import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { describe, expect, it } from 'vitest';
import type { DecodedLayer } from '../../src/@types/mosaic/DecodedLayer';
import { composeLayers } from '../../src/utils/mosaic/composeLayers';

// A 1x1 grey preview: G and B differ from R so reading the wrong byte shows.
const grey = (value: number, color: Vec3): DecodedLayer => ({
    image: { width: 1, height: 1, data: Uint8ClampedArray.from([value, 7, 9, 255]) },
    color,
});
const pixels = (layers: DecodedLayer[]) => [...composeLayers(layers).data];
const blue: Vec3 = [0, 0, 1];
const cyan: Vec3 = [0, 1, 1];
const yellow: Vec3 = [1, 1, 0];

describe('composeLayers', () => {
    it('two primaries each fill their own channel', () => {
        expect(pixels([grey(100, blue), grey(200, [1, 0, 0])])).toEqual([200, 0, 100, 255]);
    });

    it('equal greys under overlapping hues compose to the same grey', () => {
        expect(pixels([grey(120, blue), grey(120, cyan), grey(120, yellow)])).toEqual([
            120, 120, 120, 255,
        ]);
    });

    it('unequal greys average per channel by weight', () => {
        // Weight sums R 1, G 2, B 2: R = 180/1, G = (120+180)/2, B = (60+120)/2.
        expect(pixels([grey(60, blue), grey(120, cyan), grey(180, yellow)])).toEqual([
            180, 150, 90, 255,
        ]);
    });

    it('fractional weights scale and round', () => {
        // R = (0.5*100 + 200) / 1.5 = 166.67.
        expect(pixels([grey(100, [0.5, 0, 0]), grey(200, [1, 0, 0])])).toEqual([167, 0, 0, 255]);
    });

    it('a white layer is plain luminance', () => {
        expect(pixels([grey(77, [1, 1, 1])])).toEqual([77, 77, 77, 255]);
    });

    // MAST paints "no data" as flat opaque white; real signal, even a saturated star, is on the ramp below it.
    it('a pixel with no data in any layer is transparent; one layer without data leaves its share dark', () => {
        const image = (bytes: number[]) => ({
            width: 2,
            height: 1,
            data: Uint8ClampedArray.from(bytes),
        });
        const out = composeLayers([
            { image: image([255, 255, 255, 255, 255, 255, 255, 255]), color: blue },
            { image: image([12, 0, 0, 0, 60, 0, 0, 255]), color: [1, 0, 0] },
        ]);
        expect([...out.data]).toEqual([0, 0, 0, 0, 60, 0, 0, 255]);
        expect([out.width, out.height]).toEqual([2, 1]);
    });

    it('a layer without data still counts in the weight sums', () => {
        // G = 100 / (cyan 1 + yellow 1); a per-pixel sum would give 100.
        const noData: DecodedLayer = {
            image: { width: 1, height: 1, data: Uint8ClampedArray.from([40, 0, 0, 0]) },
            color: cyan,
        };
        expect(pixels([noData, grey(100, yellow)])).toEqual([100, 50, 0, 255]);
    });
});
