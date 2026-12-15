import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import type { RenderStage } from '../../../../src/@types/mosaic/export/RenderStage';
import type { StackLayer } from '../../../../src/@types/mosaic/export/StackLayer';
import { SRGB_ICC } from '../../../../src/utils/mosaic/export/encoding/icc/icc.constants';
import { psbEncoder } from '../../../../src/utils/mosaic/export/encoding/psb/psbEncoder';
import { assemble } from './assemble';
import { coverOnce } from './coverOnce';
import { readPsb } from './psbReader';

const F062: RenderStage = { kind: 'filter', filter: 'F062' };
const F158: RenderStage = { kind: 'filter', filter: 'F158' };
const COMPOSITE: RenderStage = { kind: 'composite' };
const STACK: StackLayer[] = [
    { filter: 'F062', rgb: [1, 0.5, 0] },
    { filter: 'F158', rgb: [0, 0.2, 1] },
];

const plan = (size: Vec2, tilePx: number): ExportPlan => ({
    format: 'psb',
    level: 0,
    baseName: 'roman_t',
    frame: { centre: [10, 0], fovDeg: 0.01, rotationDeg: 0, size, dpr: 1 },
    stages: [F062, F158, COMPOSITE],
    tilePx,
});

describe('psbEncoder', () => {
    it('writes every byte of every file exactly once', () => {
        const p = plan([5, 3], 2);
        const encoder = psbEncoder(p, STACK);
        expect(encoder.files.map((f) => f.name)).toEqual(['roman_t.psb']);
        expect(coverOnce(encoder, p)).toEqual([]);
    });

    // The 3 × 2 two-filter file, worked by hand. R = 34 + the resources' length: layer and mask info starts
    // there. Its u64 length (8), layer info u64 (8), global mask u32 (4), `8BIM` `Lr16` (8) and u64 length (8)
    // put the Lr16 payload at R + 36: layer count (2), then records from R + 38. Record sizes:
    // - grey `F062`: rect 16 + count 2 + 4 channels × (id 2 + u64 8) + `8BIM` 4 + key 4 + opacity, clipping,
    //   flags, filler 4 + extra length 4 = 74; extra: mask length 4 + ranges (4 + 40) + name (1 + 4 → 8) +
    //   luni (12 + 4 + 8) = 80. 154 B.
    // - fill `F062 hue`: 16 + 2 + 4 × 10 + 16 = 74; extra: mask 4 + ranges 44 + name (1 + 8 → 12) +
    //   SoCo (12 + 112) + luni (12 + 4 + 16) = 216. 290 B.
    // - composite: 74; extra: 4 + 44 + name (1 + 9 → 12) + luni (12 + 4 + 18 → 24) = 96. 170 B.
    // Records: 154 + 290 + 154 + 290 + 170 = 1058, so channel data from R + 1096. A grey or composite channel is
    // 2 + 3 × 2 × 2 = 14 B, a fill's channel 2 B: 3 × 56 + 2 × 8 = 184. Payload 2 + 1058 + 184 = 1244; layer and
    // mask length 8 + 4 + 8 + 8 + 1244 = 1272, ending at R + 1280, where the merged image's compression word
    // sits, then its planes from R + 1282, 12 B each: the file is R + 1318 B.
    const small = () => psbEncoder(plan([3, 2], 2), STACK);

    it('psb: header and section lengths of a two-filter 3 × 2 PSB', () => {
        const file = assemble(small(), []);
        // `8BPS`, version 2, 6 reserved, 3 channels, height 2, width 3 (u32 each), depth 16, mode 3 (RGB).
        expect([...file.subarray(0, 26)]).toEqual([
            0x38, 0x42, 0x50, 0x53, 0, 2, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 3, 0, 16, 0,
            3,
        ]);
        expect(new DataView(file.buffer).getUint32(26)).toBe(0); // colour mode data
        const psb = readPsb(file);
        expect(psb.resources).toBe(12 + SRGB_ICC.length + (SRGB_ICC.length % 2));
        const R = 34 + psb.resources;
        expect([psb.layerAndMask, psb.layerInfo, psb.globalMask]).toEqual([1272, 0, 0]);
        expect(psb.lr16).toEqual({ signature: '8BIM', key: 'Lr16', length: 1244, at: R + 36 });
        expect(psb.lr16End).toBe(R + 1280);
        expect([psb.mergedCompression, psb.merged, file.length]).toEqual([0, R + 1282, R + 1318]);
        // Each pixel layer's −1 plane, then R, G, B; fills' channels are bare compression words (R + 1152, R + 1216).
        expect(psb.planes).toEqual([
            [R + 1098, R + 1112, R + 1126, R + 1140],
            [],
            [R + 1162, R + 1176, R + 1190, R + 1204],
            [],
            [R + 1226, R + 1240, R + 1254, R + 1268],
        ]);
        expect(psb.compressions.flat().every((c) => c === 0)).toBe(true);
    });

    it('psb: layer records are bottom to top with their blend, clipping and visibility', () => {
        const { layers } = readPsb(assemble(small(), []));
        expect(layers.map((l) => l.name)).toEqual([
            'F062',
            'F062 hue',
            'F158',
            'F158 hue',
            'composite',
        ]);
        expect(layers.map((l) => l.luni)).toEqual(layers.map((l) => l.name));
        expect(layers.map((l) => l.blend)).toEqual(['scrn', 'mul ', 'scrn', 'mul ', 'norm']);
        expect(layers.map((l) => l.clipping)).toEqual([0, 1, 0, 1, 0]);
        expect(layers.map((l) => l.flags & 0x02)).toEqual([0, 0, 0, 0, 0x02]); // bit 1 set hides
        expect(layers.every((l) => l.signature === '8BIM' && l.opacity === 255)).toBe(true);
        const grey = {
            rect: [0, 0, 2, 3],
            channels: [-1, 0, 1, 2].map((id) => ({ id, length: 14 })),
        };
        const fill = {
            rect: [0, 0, 0, 0],
            channels: [-1, 0, 1, 2].map((id) => ({ id, length: 2 })),
        };
        layers.forEach((l, i) =>
            expect({ rect: l.rect, channels: l.channels }).toEqual(i % 2 ? fill : grey),
        );
        // SoCo: version 4, name (u32 1, a null) 6, class (u32 0, `null`) 8, items 4, key `Clr ` 8, `Objc` 4,
        // name 6, class (u32 0, `RGBC` at 44) 8, items 4 = 52; then per channel key 8 + `doub` 4 + an f64: doubles at 64, 84, 104.
        const hue = (soCo: Uint8Array) => {
            const view = new DataView(soCo.buffer, soCo.byteOffset, soCo.byteLength);
            expect(String.fromCharCode(...soCo.subarray(44, 48))).toBe('RGBC');
            return [64, 84, 104].map((at) => view.getFloat64(at));
        };
        expect(hue(layers[1].blocks.get('SoCo')!)).toEqual([255, 127.5, 0]);
        expect(hue(layers[3].blocks.get('SoCo')!)).toEqual([0, 51, 255]);
        expect(layers[1].blocks.get('SoCo')!.length).toBe(112);
    });

    it("psb: a filter band lands big-endian in its layer's three planes, its transparency opaque", () => {
        const data = new Uint16Array(6);
        data[1] = 0x1234; // pixel (1, 0)
        const file = assemble(small(), [
            { stage: F158, y: 0, block: { width: 3, height: 2, channels: 1, data } },
        ]);
        const psb = readPsb(file);
        const R = 34 + psb.resources;
        const [alpha, ...rgb] = psb.planes[2];
        expect(rgb).toEqual([R + 1176, R + 1190, R + 1204]); // F158's grey layer, from the table above
        for (const plane of rgb)
            expect([...file.subarray(plane, plane + 4)]).toEqual([0, 0, 0x12, 0x34]);
        expect(file.subarray(alpha, alpha + 12).every((b) => b === 0xff)).toBe(true);
    });

    it('psb: image resource 1039 holds the sRGB profile', () => {
        const file = assemble(small(), []);
        const view = new DataView(file.buffer);
        expect(String.fromCharCode(...file.subarray(34, 38))).toBe('8BIM');
        expect([view.getUint16(38), view.getUint16(40), view.getUint32(42)]).toEqual([
            0x040f,
            0,
            SRGB_ICC.length,
        ]);
        expect(file.slice(46, 46 + SRGB_ICC.length)).toEqual(SRGB_ICC);
        if (SRGB_ICC.length % 2) expect(file[46 + SRGB_ICC.length]).toBe(0);
    });

    it('psb: a composite band lands in the hidden layer and the merged image', () => {
        const data = new Uint16Array(9);
        data.set([0x0102, 0x0304, 0x0506], 0); // pixel (0, 1): the band starts at row 1
        const file = assemble(small(), [
            { stage: COMPOSITE, y: 1, block: { width: 3, height: 1, channels: 3, data } },
        ]);
        const psb = readPsb(file);
        const view = new DataView(file.buffer);
        const read = (starts: number[]) => starts.map((s) => view.getUint16(s + 6)); // row 1 = 3 px × 2 B in
        expect(read(psb.planes[4])).toEqual([0xffff, 0x0102, 0x0304, 0x0506]); // −1 first, opaque
        expect(read([0, 12, 24].map((c) => psb.merged + c))).toEqual([0x0102, 0x0304, 0x0506]);
    });
});
