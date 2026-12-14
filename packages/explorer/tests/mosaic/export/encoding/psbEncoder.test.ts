import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { BandSlice } from '../../../../src/@types/mosaic/export/encoding/BandSlice';
import type { Encoder } from '../../../../src/@types/mosaic/export/encoding/Encoder';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import type { RenderStage } from '../../../../src/@types/mosaic/export/RenderStage';
import type { StackLayer } from '../../../../src/@types/mosaic/export/StackLayer';
import { SRGB_ICC } from '../../../../src/utils/mosaic/export/encoding/icc/icc.constants';
import { bigEndianPlanes } from '../../../../src/utils/mosaic/export/encoding/psb/bigEndianPlanes';
import { psbEncoder } from '../../../../src/utils/mosaic/export/encoding/psb/psbEncoder';
import { coverOnce } from './coverOnce';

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

/** The one file's bytes after its fixed placements and the given bands' writes. */
function assemble(encoder: Encoder, bands: BandSlice[]): Uint8Array {
    const [{ size, fixed }] = encoder.files;
    const file = new Uint8Array(size);
    for (const p of fixed) file.set(p.bytes, p.offset);
    for (const w of bands.flatMap((b) => encoder.place(b))) file.set(w.bytes, w.offset);
    return file;
}

/** A PSB reader written from Adobe's Photoshop File Formats spec (version 2), independent of the encoder. */
function readPsb(file: Uint8Array) {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    let at = 26; // past the header
    const take = (n: number) => (at += n) - n;
    const skip = (n: number) => void take(n); // not `at += u32()`: that reads `at` before u32() moves it
    const [u8, u16, i16] = [
        () => file[take(1)],
        () => view.getUint16(take(2)),
        () => view.getInt16(take(2)),
    ];
    const [u32, i32] = [() => view.getUint32(take(4)), () => view.getInt32(take(4))];
    const u64 = () => u32() * 2 ** 32 + u32();
    const text = (n: number) => String.fromCharCode(...file.subarray(take(n), at));
    skip(u32()); // colour mode data
    const resources = u32();
    skip(resources);
    const layerAndMask = u64();
    const layerAndMaskEnd = at + layerAndMask;
    const layerInfo = u64();
    const globalMask = u32();
    const lr16 = { signature: text(4), key: text(4), length: u64(), at };
    const layers = Array.from({ length: i16() }, () => {
        const rect = [i32(), i32(), i32(), i32()];
        const channels = Array.from({ length: u16() }, () => ({ id: i16(), length: u64() }));
        const [signature, blend] = [text(4), text(4)];
        const [opacity, clipping, flags] = [u8(), u8(), u8(), u8()];
        const extraEnd = u32() + at;
        skip(u32()); // layer mask data
        skip(u32()); // blending ranges
        const nameLength = u8();
        const name = text(nameLength);
        skip((4 - ((1 + nameLength) % 4)) % 4); // Pascal string padded to 4
        const blocks = new Map<string, Uint8Array>();
        while (at < extraEnd) {
            expect(text(4)).toBe('8BIM');
            const key = text(4);
            const length = u32();
            blocks.set(key, file.subarray(take(length), at));
        }
        const luni = blocks.get('luni')!;
        const unicode = new DataView(luni.buffer, luni.byteOffset);
        const chars = Array.from({ length: unicode.getUint32(0) }, (_, i) =>
            unicode.getUint16(4 + 2 * i),
        );
        const fields = { rect, channels, signature, blend, opacity, clipping, flags, name, blocks };
        return { ...fields, luni: String.fromCharCode(...chars) };
    });
    // A channel's data: compression u16, then its plane; `planes` holds where each non-empty plane's samples start.
    const planes = layers.map(({ channels }) =>
        channels.flatMap(({ length }) => {
            const start = take(length);
            expect(view.getUint16(start)).toBe(0);
            return length > 2 ? [start + 2] : [];
        }),
    );
    const lr16End = at;
    at = layerAndMaskEnd;
    const mergedCompression = u16();
    return {
        resources,
        layerAndMask,
        layerAndMaskEnd,
        layerInfo,
        globalMask,
        lr16,
        layers,
        planes,
        lr16End,
        mergedCompression,
        merged: at,
    };
}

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
    // - grey `F062`: rect 16 + count 2 + 3 channels × (id 2 + u64 8) + `8BIM` 4 + key 4 + opacity, clipping,
    //   flags, filler 4 + extra length 4 = 64; extra: mask 4 + ranges 4 + name (1 + 4 → 8) + luni (12 + 4 + 8) = 40.
    //   104 B.
    // - fill `F062 hue`: 16 + 2 + 4 × 10 + 16 = 74; extra: 8 + name (1 + 8 → 12) + luni (12 + 4 + 16) +
    //   SoCo (12 + 112) = 176. 250 B.
    // - composite: 64; extra: 8 + name (1 + 9 → 12) + luni (12 + 4 + 18 → 24) = 56. 120 B.
    // Records: 104 + 250 + 104 + 250 + 120 = 828, so channel data from R + 866. A grey or composite channel is
    // 2 + 3 × 2 × 2 = 14 B, a fill's channel 2 B: 3 × 42 + 2 × 8 = 142. Payload 2 + 828 + 142 = 972, a multiple
    // of 4 (no pad); layer and mask length 8 + 4 + 8 + 8 + 972 = 1000, ending at R + 1008, where the merged
    // image's compression word sits, then its planes from R + 1010, 12 B each: the file is R + 1046 B.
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
        expect([psb.layerAndMask, psb.layerInfo, psb.globalMask]).toEqual([1000, 0, 0]);
        expect(psb.lr16).toEqual({ signature: '8BIM', key: 'Lr16', length: 972, at: R + 36 });
        expect(psb.lr16End).toBe(R + 1008);
        expect([psb.mergedCompression, psb.merged, file.length]).toEqual([0, R + 1010, R + 1046]);
        // Fill layers' channels are bare compression words, at R + 908 and R + 958 (8 B each).
        expect(psb.planes).toEqual([
            [R + 868, R + 882, R + 896],
            [],
            [R + 918, R + 932, R + 946],
            [],
            [R + 968, R + 982, R + 996],
        ]);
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
        const grey = { rect: [0, 0, 2, 3], channels: [0, 1, 2].map((id) => ({ id, length: 14 })) };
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

    it("psb: a filter band lands big-endian in its layer's three planes", () => {
        const data = new Uint16Array(6);
        data[1] = 0x1234; // pixel (1, 0)
        const file = assemble(small(), [
            { stage: F158, y: 0, block: { width: 3, height: 2, channels: 1, data } },
        ]);
        const psb = readPsb(file);
        const R = 34 + psb.resources;
        expect(psb.planes[2]).toEqual([R + 918, R + 932, R + 946]); // F158's grey layer, from the table above
        for (const plane of psb.planes[2])
            expect([...file.subarray(plane, plane + 4)]).toEqual([0, 0, 0x12, 0x34]);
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
        expect(read(psb.planes[4])).toEqual([0x0102, 0x0304, 0x0506]);
        expect(read([0, 12, 24].map((c) => psb.merged + c))).toEqual([0x0102, 0x0304, 0x0506]);
    });

    it('psb: a 5 × 3 file pads Lr16 to 4 and its merged image starts past the pad', () => {
        // Records as the 3 × 2 table (828 B). A grey or composite channel is 2 + 5 × 3 × 2 = 32 B: channel data
        // 3 × 96 + 2 × 8 = 304, payload 2 + 828 + 304 = 1134, padded to 1136. Layer and mask length
        // 8 + 4 + 8 + 8 + 1136 = 1164, ending at R + 1172; Lr16's data ends at R + 36 + 1134 = R + 1170.
        // Merged planes from R + 1174, 30 B each: the file is R + 1264 B.
        const data = new Uint16Array(15);
        data.set([0x0a0b, 0x0c0d, 0x0e0f], 12); // pixel (4, 2): the last band is row 2 alone
        const band = {
            stage: COMPOSITE,
            y: 2,
            block: { width: 5, height: 1, channels: 3 as const, data },
        };
        const file = assemble(psbEncoder(plan([5, 3], 2), STACK), [band]);
        const psb = readPsb(file);
        const R = 34 + psb.resources;
        expect([psb.lr16.length, psb.lr16End, psb.layerAndMaskEnd]).toEqual([
            1136,
            R + 1170,
            R + 1172,
        ]);
        expect([file[R + 1170], file[R + 1171]]).toEqual([0, 0]);
        expect([psb.merged, file.length]).toEqual([psb.layerAndMaskEnd + 2, R + 1264]);
        const view = new DataView(file.buffer);
        const pixel = (2 * 5 + 4) * 2;
        expect([0, 30, 60].map((c) => view.getUint16(psb.merged + c + pixel))).toEqual([
            0x0a0b, 0x0c0d, 0x0e0f,
        ]);
    });

    it('bigEndianPlanes round-trips', () => {
        const data = new Uint16Array([0x0102, 0xa1b2, 0xfffe, 0x0001, 0x8000, 0x7fff]);
        const planes = bigEndianPlanes({ width: 2, height: 1, channels: 3, data });
        const back = planes.map((p) => [0, 2].map((at) => new DataView(p.buffer).getUint16(at)));
        expect(back).toEqual([
            [0x0102, 0x0001],
            [0xa1b2, 0x8000],
            [0xfffe, 0x7fff],
        ]);
    });
});
