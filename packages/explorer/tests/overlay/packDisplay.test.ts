import { describe, expect, it } from 'vitest';
import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { MosaicDisplay } from '../../src/@types/mosaic/MosaicDisplay';
import { PREVIEW_SPREAD } from '../../src/services/mosaicOverlay/mosaicOverlay.constants';
import { packContrast } from '../../src/services/mosaicOverlay/utils/packContrast';
import { packDisplay } from '../../src/services/mosaicOverlay/utils/packDisplay';

const display: MosaicDisplay = {
    layers: [
        {
            filter: 'F158',
            group: 0,
            sky: 0.36,
            spread: 1.6,
            gain: 2,
            measured: true,
            sigmas: [0.016, 0.008],
        },
        {
            filter: 'F213',
            group: 1,
            sky: 0.5,
            spread: 3,
            gain: 1,
            measured: false,
            sigmas: [],
        },
    ],
    groupWeights: [
        [1, 0.5, 0.25],
        [0, 0, 1],
    ],
    stretch: {
        curve: 'log',
        black: 0.1,
        white: 0.9,
        softness: 0.05,
        soften: 'fixed',
        noiseSigmas: 3,
    },
    combine: 'add',
    colormap: 'grey',
    offsets: { r_f158: 0.02 },
    fade: null,
    gain: 1.5,
    opacity: 0.75,
    luminance: 0,
    tone: { contrast: 1, curve: [0, 0.25, 0.5, 0.75, 1], tangents: [1, 1, 1, 1, 1] },
    saturation: { saturation: 1, vibrance: 0 },
    contrast: { radius: 20, compress: 0, knee: 0.25, detail: 1 },
    balance: null,
};
const f32 = (values: number[]) => values.map(Math.fround);

// Positions from the WGSL table (overlayShaders.constants), in floats. Layer: anchor 0-2, tileOffset 3, sky 4,
// spread 5, filterGain 6, preview 7, stretchSigma 8, fadeSigma 9. Group: weight 0-2. Display: three u32 words,
// then black 3 .. opacity 7, soften u32 8, noiseSigmas 9, fade u32 10, fadeK 11, lumAmount 12, curveY 16-19,
// curveM 20-23, curveY4 24, curveM4 25, contrast 26, saturation 27, vibrance 28, contrastCompress 30,
// contrastKnee 31, contrastDetail 32.
describe('packDisplay', () => {
    it('lays the 48 B layer record and a weight-only group record, each at a 256-byte stride', () => {
        const { layers, groups } = packDisplay(display, [
            {
                anchor: [1, 2, 3],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram: null,
                previewSky: null,
                level: 0,
            },
            {
                anchor: [4, 5, 6],
                filter: 'F213',
                fileSetName: 'r_f213',
                histogram: null,
                previewSky: 0.2,
                level: 0,
            },
        ]);
        expect(layers.byteLength).toBe(2 * 256);
        expect(Array.from(layers.subarray(0, 8))).toEqual(f32([1, 2, 3, 0.02, 0.36, 1.6, 2, 0]));
        // A preview without its coadd's histogram: no tile offset, its own sky, the preview spread; no σ pooled.
        expect(Array.from(layers.subarray(64, 74))).toEqual(
            f32([4, 5, 6, 0, 0.2, PREVIEW_SPREAD, 1, 1, NaN, NaN]),
        );
        expect(groups.byteLength).toBe(2 * 256);
        expect(Array.from(groups.subarray(0, 3))).toEqual(f32([1, 0.5, 0.25]));
        expect(Array.from(groups.subarray(64, 67))).toEqual([0, 0, 1]);
    });

    it('writes the display row and the pooled σ over the spread at layer bytes 32 and 36', () => {
        const noisy: MosaicDisplay = {
            ...display,
            stretch: { ...display.stretch, soften: 'noise', noiseSigmas: 2.5 },
            fade: 2,
        };
        const { display: row, layers } = packDisplay(noisy, [
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram: null,
                previewSky: null,
                level: 1,
            },
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram: null,
                previewSky: 0.2,
                level: 0,
            },
        ]);
        const words = new Uint32Array(row.buffer);
        expect(Array.from(words.subarray(0, 3))).toEqual([2, 1, 2]);
        expect(Array.from(row.subarray(3, 8))).toEqual(f32([0.1, 0.9, 0.05, 1.5, 0.75]));
        expect([words[8], row[9], words[10], row[11]]).toEqual([1, 2.5, 1, 2]);
        // Level-0 σ 0.016 and level-1 σ 0.008 over spread 1.6; a preview softens by the same σ and draws no fade.
        expect(Array.from(layers.subarray(8, 10))).toEqual(f32([0.01, 0.005]));
        expect(Array.from(layers.subarray(64 + 8, 64 + 10))).toEqual(f32([0.01, NaN]));

        const plain = new Uint32Array(packDisplay(display, []).display.buffer);
        expect([plain[8], plain[10], plain[11]]).toEqual([0, 0, 0]);
    });

    it('packDisplay writes lumAmount at byte 48', () => {
        const row = packDisplay({ ...display, luminance: 0.6 }, []).display;
        expect(row[12]).toBe(Math.fround(0.6));
    });

    it('packDisplay writes the curve at bytes 64 and 80, contrast at 104', () => {
        const tone = {
            contrast: 1.5,
            curve: [0, 0.35, 0.6, 0.8, 1],
            tangents: [1.4, 1.2, 0.9, 0.8, 0.8],
        };
        const saturation = { saturation: 1.3, vibrance: 0.4 };
        const row = packDisplay({ ...display, tone, saturation }, []).display;
        expect(row.byteLength).toBe(144);
        // curveY vec4f @64, curveM vec4f @80, curveY4 @96, curveM4 @100, contrast @104, saturation @108, vibrance @112.
        expect(Array.from(row.subarray(16, 29))).toEqual(
            f32([0, 0.35, 0.6, 0.8, 1.4, 1.2, 0.9, 0.8, 1, 0.8, 1.5, 1.3, 0.4]),
        );
    });

    it('packDisplay writes contrast at 120–128', () => {
        const contrast = { radius: 30, compress: 0.4, knee: 0.2, detail: 1.3 };
        const row = packDisplay({ ...display, contrast }, []).display;
        expect(Array.from(row.subarray(30, 33))).toEqual(f32([0.4, 0.2, 1.3]));
    });

    it('packDisplay writes balanceOn at 116 and one 32 B anchor record per layer', () => {
        expect(packDisplay(display, []).display[29]).toBe(0);
        expect(packDisplay(display, []).anchors.length).toBe(0);
        const anchor = { sky: 0.4, low: 0.36, high: 1.96, sigma: 0.016 };
        const balance = [
            { ...anchor, filter: 'F213', group: 1 },
            { ...anchor, filter: 'F146', group: 'luminance' as const },
        ];
        const { display: row, anchors } = packDisplay({ ...display, balance }, []);
        expect(row[29]).toBe(1);
        expect(anchors.byteLength).toBe(2 * 32);
        // weight vec3f @0 (its group's), group i32 @12 (-1 luminance), sky @16, low @20, spread @24, stretchSigma @28
        // (σ 0.016 over spread 1.6).
        const groups = new Int32Array(anchors.buffer);
        expect([groups[3], groups[8 + 3]]).toEqual([1, -1]);
        expect(Array.from(anchors.subarray(0, 3))).toEqual([0, 0, 1]);
        expect(Array.from(anchors.subarray(4, 8))).toEqual(f32([0.4, 0.36, 1.6, 0.01]));
        expect(Array.from(anchors.subarray(8, 11))).toEqual([0, 0, 0]);
    });

    it('packContrast lays the uv map at 0 and 8 and sigmaPx at 16', () => {
        const row = packContrast({
            view: { centre: [0, 0], fovDeg: 1, rotationDeg: 0, size: [10, 10], dpr: 1 },
            uvScale: [0.001, 0.002],
            uvOffset: [0.25, 0.3],
            sigmaPx: 3.5,
        });
        expect(row.byteLength).toBe(32);
        expect(Array.from(row.subarray(0, 5))).toEqual(f32([0.001, 0.002, 0.25, 0.3, 3.5]));
    });

    it('keeps a zero spread, a zero filter gain and black == white from dividing by zero', () => {
        const flat: MosaicDisplay = {
            ...display,
            layers: [{ ...display.layers[0], spread: 0, gain: 0 }],
            stretch: { ...display.stretch, black: 0.4, white: 0.4 },
        };
        const { display: row, layers } = packDisplay(flat, [
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram: null,
                previewSky: 0.2,
                level: 0,
            },
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram: null,
                previewSky: null,
                level: 0,
            },
        ]);
        expect(layers[64 + 5]).toBeGreaterThan(0);
        expect(layers[64 + 6]).toBeGreaterThan(0);
        expect(row[4]).toBeGreaterThan(row[3]);
    });

    it("maps a preview through its cell's own p2-p98 onto the float normalisation, tile offset included", () => {
        // asinh 0..2 in 200 equal bins: the cell's p2 and p98 are values a MAST preview would stretch between.
        const histogram: Histogram = { min: 0, max: 2, counts: Array(200).fill(1) };
        const [p2, p98] = [2, 98].map((p) => histogramPercentile(histogram, p));
        const { layers } = packDisplay(display, [
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                fileSetName: 'r_f158',
                histogram,
                previewSky: 0.2,
                level: 0,
            },
        ]);
        const [tileOffset, sky, spread, gain] = [layers[3], layers[4], layers[5], layers[6]];
        for (const v of [0, 0.5, 1]) {
            const x = p2 + v * (p98 - p2);
            const float = ((x - 0.02 - 0.36) / 1.6) * 2;
            expect(((v - tileOffset - sky) / spread) * gain).toBeCloseTo(float, 5);
        }
    });
});
