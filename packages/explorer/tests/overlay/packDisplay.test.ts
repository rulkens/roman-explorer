import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../src/@types/mosaic/display/MosaicDisplay';
import { packBlurFrame } from '../../src/services/mosaicOverlay/utils/packBlurFrame';
import { packDisplay } from '../../src/services/mosaicOverlay/utils/packDisplay';
import { CLIP_INSPECT_OFF } from '../../src/utils/mosaic/histogram/histogram.constants';

const display: MosaicDisplay = {
    layers: [
        {
            filter: 'F158',
            group: 0,
            luminance: 1,
            sky: 0.36,
            spread: 1.6,
            gain: 2,
            measured: true,
            sigmas: [0.016, 0.008],
        },
        {
            filter: 'F213',
            group: 1,
            luminance: 0,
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
    planes: {},
    fade: null,
    gain: 1.5,
    luminance: 0,
    tone: { contrast: 1, curve: [0, 0.25, 0.5, 0.75, 1], tangents: [1, 1, 1, 1, 1] },
    saturation: { saturation: 1, vibrance: 0 },
    localContrast: { radius: 20, compress: 0, knee: 0.25, detail: 1 },
    chroma: { radius: 0, fade: 0 },
    balance: null,
};
const f32 = (values: number[]) => values.map(Math.fround);

// Positions from the WGSL table (shaders/accumulate/io.wesl, mix/io.wesl), in floats. Layer: anchor 0-2, luminance weight 3, background
// 4-6, sky 7, spread 8, filterGain 9, stretchSigma 10, fadeSigma 11. Group: weight 0-2. Display: three u32 words,
// then black 3 .. opacity 7, soften u32 8, noiseSigmas 9, fade u32 10, fadeK 11, lumAmount 12, curveY 16-19,
// curveM 20-23, curveY4 24, curveM4 25, contrast 26, saturation 27, vibrance 28, contrastCompress 30,
// contrastKnee 31, contrastDetail 32.
describe('packDisplay', () => {
    it('lays the 48 B layer record and a weight-only group record, each at a 256-byte stride', () => {
        const { layers, groups } = packDisplay(display, 1, CLIP_INSPECT_OFF, [
            {
                anchor: [1, 2, 3],
                filter: 'F158',
                background: [0.02, 0, 0],
                level: 0,
            },
            {
                anchor: [4, 5, 6],
                filter: 'F213',
                background: [0, 0, 0],
                level: 0,
            },
        ]);
        expect(layers.byteLength).toBe(2 * 256);
        expect(Array.from(layers.subarray(0, 10))).toEqual(
            f32([1, 2, 3, 1, 0.02, 0, 0, 0.36, 1.6, 2]),
        );
        // A filter with no σ pooled writes NaN.
        expect(Array.from(layers.subarray(64, 76))).toEqual(
            f32([4, 5, 6, 0, 0, 0, 0, 0.5, 3, 1, NaN, NaN]),
        );
        expect(groups.byteLength).toBe(2 * 256);
        expect(Array.from(groups.subarray(0, 3))).toEqual(f32([1, 0.5, 0.25]));
        expect(Array.from(groups.subarray(64, 67))).toEqual([0, 0, 1]);
    });

    it('writes the display row and the pooled σ over the spread at layer bytes 40 and 44', () => {
        const noisy: MosaicDisplay = {
            ...display,
            stretch: { ...display.stretch, soften: 'noise', noiseSigmas: 2.5 },
            fade: 2,
        };
        const { display: row, layers } = packDisplay(noisy, 0.75, CLIP_INSPECT_OFF, [
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                background: [0.02, 0, 0],
                level: 1,
            },
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                background: [0.02, 0, 0],
                level: 0,
            },
        ]);
        const words = new Uint32Array(row.buffer);
        expect(Array.from(words.subarray(0, 3))).toEqual([2, 1, 2]);
        expect(Array.from(row.subarray(3, 8))).toEqual(f32([0.1, 0.9, 0.05, 1.5, 0.75]));
        expect([words[8], row[9], words[10], row[11]]).toEqual([1, 2.5, 1, 2]);
        // Level-0 σ 0.016 and level-1 σ 0.008 over spread 1.6: the stretch takes level 0's, the fade the drawn level's.
        expect(Array.from(layers.subarray(10, 12))).toEqual(f32([0.01, 0.005]));
        expect(Array.from(layers.subarray(64 + 10, 64 + 12))).toEqual(f32([0.01, 0.01]));

        const plain = new Uint32Array(packDisplay(display, 1, CLIP_INSPECT_OFF, []).display.buffer);
        expect([plain[8], plain[10], plain[11]]).toEqual([0, 0, 0]);
    });

    it('packDisplay writes lumAmount at byte 48', () => {
        const row = packDisplay({ ...display, luminance: 0.6 }, 1, CLIP_INSPECT_OFF, []).display;
        expect(row[12]).toBe(Math.fround(0.6));
    });

    it('packDisplay writes the curve at bytes 64 and 80, contrast at 104', () => {
        const tone = {
            contrast: 1.5,
            curve: [0, 0.35, 0.6, 0.8, 1],
            tangents: [1.4, 1.2, 0.9, 0.8, 0.8],
        };
        const saturation = { saturation: 1.3, vibrance: 0.4 };
        const row = packDisplay({ ...display, tone, saturation }, 1, CLIP_INSPECT_OFF, []).display;
        expect(row.byteLength).toBe(144);
        // curveY vec4f @64, curveM vec4f @80, curveY4 @96, curveM4 @100, contrast @104, saturation @108, vibrance @112.
        expect(Array.from(row.subarray(16, 29))).toEqual(
            f32([0, 0.35, 0.6, 0.8, 1.4, 1.2, 0.9, 0.8, 1, 0.8, 1.5, 1.3, 0.4]),
        );
    });

    it('packDisplay writes contrast at 120–128', () => {
        const contrast = { radius: 30, compress: 0.4, knee: 0.2, detail: 1.3 };
        const row = packDisplay(
            { ...display, localContrast: contrast },
            1,
            CLIP_INSPECT_OFF,
            [],
        ).display;
        expect(Array.from(row.subarray(30, 33))).toEqual(f32([0.4, 0.2, 1.3]));
    });

    it('packDisplay writes chromaFade at byte 132', () => {
        const row = packDisplay(
            { ...display, chroma: { radius: 0.15, fade: 3 } },
            1,
            CLIP_INSPECT_OFF,
            [],
        ).display;
        expect(row[33]).toBe(3);
    });

    it('packDisplay writes the clip inspect code at word 34 and keeps the row at 144 B', () => {
        const codeOf = (shadows: boolean, highlights: boolean) => {
            const row = packDisplay(display, 1, { shadows, highlights }, []).display;
            expect(row.byteLength).toBe(144);
            return new Uint32Array(row.buffer)[34];
        };
        expect([codeOf(true, false), codeOf(false, true), codeOf(true, true)]).toEqual([1, 2, 3]);
        const off = packDisplay(display, 1, CLIP_INSPECT_OFF, []).display;
        expect(off.byteLength).toBe(144);
        expect(new Uint32Array(off.buffer)[34]).toBe(0);
    });

    it('packDisplay writes balanceOn at 116 and one 48 B anchor record per layer: its group at 12, weight at 32', () => {
        expect(packDisplay(display, 1, CLIP_INSPECT_OFF, []).display[29]).toBe(0);
        expect(packDisplay(display, 1, CLIP_INSPECT_OFF, []).anchors.length).toBe(0);
        const anchor = { p50: 0.4, low: 0.36, spread: 1.6, sigma: 0.016 };
        const balance = [
            { ...anchor, group: 1, luminance: 0 },
            { ...anchor, group: 0, luminance: 1.5 },
        ];
        const { display: row, anchors } = packDisplay(
            { ...display, balance },
            1,
            CLIP_INSPECT_OFF,
            [],
        );
        expect(row[29]).toBe(1);
        expect(anchors.byteLength).toBe(2 * 48);
        // weight vec3f @0 (its group's), group i32 @12, sky @16, low @20, spread @24, stretchSigma @28 (σ 0.016 over
        // spread 1.6), luminance @32. No sentinel: every record's group is a colour group.
        const groups = new Int32Array(anchors.buffer);
        expect([groups[3], groups[12 + 3]]).toEqual([1, 0]);
        expect(Array.from(anchors.subarray(0, 3))).toEqual([0, 0, 1]);
        expect(Array.from(anchors.subarray(4, 9))).toEqual(f32([0.4, 0.36, 1.6, 0.01, 0]));
        expect(Array.from(anchors.subarray(12, 15))).toEqual(f32([1, 0.5, 0.25]));
        expect(anchors[12 + 8]).toBe(1.5);
    });

    it('packBlurFrame lays the uv map at 0 and 8 and sigmaPx at 16', () => {
        const row = packBlurFrame({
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
        const { display: row, layers } = packDisplay(flat, 1, CLIP_INSPECT_OFF, [
            {
                anchor: [1, 0, 0],
                filter: 'F158',
                background: [0.02, 0, 0],
                level: 0,
            },
        ]);
        expect(layers[8]).toBeGreaterThan(0);
        expect(layers[9]).toBeGreaterThan(0);
        expect(row[4]).toBeGreaterThan(row[3]);
    });
});
