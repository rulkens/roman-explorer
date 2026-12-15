import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { describe, expect, it } from 'vitest';
import type { Encoder } from '../../../../src/@types/mosaic/export/encoding/Encoder';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import type { RenderStage } from '../../../../src/@types/mosaic/export/RenderStage';
import {
    SGREY_ICC,
    SRGB_ICC,
} from '../../../../src/utils/mosaic/export/encoding/icc/icc.constants';
import { photoshopScript } from '../../../../src/utils/mosaic/export/encoding/tiff/photoshopScript';
import { tiffSetEncoder } from '../../../../src/utils/mosaic/export/encoding/tiff/tiffSetEncoder';
import { coverOnce } from './coverOnce';

const F062: RenderStage = { kind: 'filter', filter: 'F062' };
const F158: RenderStage = { kind: 'filter', filter: 'F158' };
const COMPOSITE: RenderStage = { kind: 'composite' };

const plan = (size: Vec2, tilePx: number, stages: RenderStage[]): ExportPlan => ({
    format: 'tiffSet',
    level: 0,
    baseName: 'roman_t',
    frame: { centre: [10, 0], fovDeg: 0.01, rotationDeg: 0, size, dpr: 1 },
    stages,
    tilePx,
});

/** Every file's bytes after its fixed placements and the given bands' writes. */
function assemble(encoder: Encoder, bands: Parameters<Encoder['place']>[0][]) {
    const files = new Map(encoder.files.map((f) => [f.name, new Uint8Array(f.size)]));
    for (const f of encoder.files)
        for (const p of f.fixed) files.get(f.name)!.set(p.bytes, p.offset);
    for (const w of bands.flatMap((b) => encoder.place(b)))
        files.get(w.file)!.set(w.bytes, w.offset);
    return files;
}

/** An IFD reader written from TIFF 6.0, independent of the encoder: tag → its values (or offset). */
function readIfd(file: Uint8Array) {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    expect([file[0], file[1], view.getUint16(2, true)]).toEqual([0x49, 0x49, 42]);
    const ifd = view.getUint32(4, true);
    const entries = view.getUint16(ifd, true);
    expect(entries).toBe(14);
    expect(view.getUint32(ifd + 2 + 12 * entries, true)).toBe(0); // the only IFD: next is 0
    const tags = new Map<number, { type: number; count: number; values: number[]; at: number }>();
    for (let i = 0; i < entries; i++) {
        const e = ifd + 2 + 12 * i;
        const [type, count] = [view.getUint16(e + 2, true), view.getUint32(e + 4, true)];
        // TIFF 6.0 field sizes: SHORT 2, LONG 4, RATIONAL 8, UNDEFINED 1. Only SHORT and LONG values are decoded.
        const size = type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 1;
        const at = size * count <= 4 ? e + 8 : view.getUint32(e + 8, true);
        const read = (k: number) =>
            type === 3
                ? view.getUint16(at + 2 * k, true)
                : type === 4
                  ? view.getUint32(at + 4 * k, true)
                  : 0;
        tags.set(view.getUint16(e, true), {
            type,
            count,
            values: Array.from({ length: count }, (_, k) => read(k)),
            at,
        });
    }
    const order = [...tags.keys()];
    expect(order).toEqual([...order].sort((a, b) => a - b)); // TIFF 6.0: ascending tag order
    return tags;
}

describe('tiffSetEncoder', () => {
    it('writes every byte of every file exactly once', () => {
        const p = plan([5, 3], 2, [F062, F158, COMPOSITE]);
        const encoder = tiffSetEncoder(p, []);
        expect(encoder.files.map((f) => f.name)).toEqual([
            'roman_t_F062.tif',
            'roman_t_F158.tif',
            'roman_t_composite.tif',
            'roman_t.jsx',
        ]);
        expect(coverOnce(encoder, p)).toEqual([]);
    });

    it('tiff: a grey 3 × 2 file reads back as 16-bit greyscale', () => {
        const p = plan([3, 2], 1, [F158, COMPOSITE]);
        const band = (y: number, samples: number[]) => ({
            stage: F158,
            y,
            block: { width: 3, height: 1, channels: 1 as const, data: new Uint16Array(samples) },
        });
        const file = assemble(tiffSetEncoder(p, []), [
            band(0, [0x0102, 0x0304, 0x0506]),
            band(1, [0x0708, 0x090a, 0xfffe]),
        ]).get('roman_t_F158.tif')!;
        const tags = readIfd(file);
        expect(tags.get(256)!.values).toEqual([3]);
        expect(tags.get(257)!.values).toEqual([2]);
        expect(tags.get(258)!.values).toEqual([16]);
        expect(tags.get(277)!.values).toEqual([1]);
        expect(tags.get(262)!.values).toEqual([1]);
        expect(tags.get(259)!.values).toEqual([1]);
        expect(tags.get(278)!.values).toEqual([1]);
        // IFD 8 + 2 + 14 × 12 + 4 = 182. Out of line, even: StripOffsets 2 × 4 B (182), StripByteCounts
        // 2 × 4 B (190), X and Y resolution 8 B each (198, 206), the 360 B grey profile from 214: data at 574.
        expect(tags.get(273)!.values).toEqual([574, 580]);
        expect(tags.get(279)!.values).toEqual([6, 6]); // one row of 3 px × 2 B per strip: 12 B in all
        expect(file.length).toBe(574 + 12);
        const view = new DataView(file.buffer);
        const samples = [0, 2, 4, 6, 8, 10].map((b) => view.getUint16(574 + b, true));
        expect(samples).toEqual([0x0102, 0x0304, 0x0506, 0x0708, 0x090a, 0xfffe]);
    });

    it('tiff: a shorter last strip counts only its rows', () => {
        const file = assemble(tiffSetEncoder(plan([3, 3], 2, [F158, COMPOSITE]), []), []).get(
            'roman_t_F158.tif',
        )!;
        const tags = readIfd(file);
        expect(tags.get(278)!.values).toEqual([2]);
        // Two strips, so the same out-of-line layout as the 3 × 2 grey file: data at 574. A row is
        // 3 px × 2 B = 6 B: two rows (12 B) at 574, then the last row alone (6 B) at 586.
        expect(tags.get(273)!.values).toEqual([574, 586]);
        expect(tags.get(279)!.values).toEqual([12, 6]);
        expect(file.length).toBe(574 + 18);
    });

    it('tiff: the composite reads back as 16-bit RGB with BitsPerSample [16, 16, 16]', () => {
        const p = plan([3, 2], 1, [COMPOSITE]);
        const rgb = new Uint16Array(9);
        rgb.set([0x0102, 0x0304, 0x0506], 3); // pixel (1, 1)
        const file = assemble(tiffSetEncoder(p, []), [
            { stage: COMPOSITE, y: 1, block: { width: 3, height: 1, channels: 3, data: rgb } },
        ]).get('roman_t_composite.tif')!;
        const tags = readIfd(file);
        expect(tags.get(258)!.values).toEqual([16, 16, 16]);
        expect(tags.get(277)!.values).toEqual([3]);
        expect(tags.get(262)!.values).toEqual([2]);
        expect(tags.get(284)!.values).toEqual([1]);
        // As the grey file, with BitsPerSample's 6 B first (182): strips at 188 and 196, resolutions at
        // 204 and 212, the 480 B sRGB profile from 220: data at 700, a row 3 px × 3 × 2 B = 18 B.
        expect(tags.get(273)!.values).toEqual([700, 718]);
        expect(tags.get(279)!.values).toEqual([18, 18]);
        const view = new DataView(file.buffer);
        expect([0, 2, 4].map((b) => view.getUint16(718 + 6 + b, true))).toEqual([
            0x0102, 0x0304, 0x0506,
        ]);
    });

    it('tiff: tag 34675 holds the grey profile in a grey file and the sRGB profile in an RGB file', () => {
        const files = assemble(tiffSetEncoder(plan([3, 2], 2, [F158, COMPOSITE]), []), []);
        const colourSpace = (icc: Uint8Array) => String.fromCharCode(...icc.slice(16, 20)); // ICC header, bytes 16-19
        for (const [name, profile, space] of [
            ['roman_t_F158.tif', SGREY_ICC, 'GRAY'],
            ['roman_t_composite.tif', SRGB_ICC, 'RGB '],
        ] as const) {
            const file = files.get(name)!;
            const icc = readIfd(file).get(34675)!;
            expect([icc.type, icc.count, icc.at % 2]).toEqual([7, profile.length, 0]);
            const embedded = file.slice(icc.at, icc.at + icc.count);
            expect(embedded).toEqual(profile);
            expect(colourSpace(embedded)).toBe(space);
        }
    });

    it('photoshopScript names the filter files bottom to top in mix order and the composite once', () => {
        const script = photoshopScript(plan([3, 2], 2, [F062, F158, COMPOSITE]), [
            { filter: 'F062', rgb: [1, 0.5, 0] },
            { filter: 'F158', rgb: [0, 0.2, 1] },
        ]);
        const at = (s: string) => script.indexOf(s);
        expect(at('roman_t_F062.tif')).toBeGreaterThan(-1);
        expect(at('roman_t_F062.tif')).toBeLessThan(at('roman_t_F158.tif'));
        expect(script.split('roman_t_composite.tif').length).toBe(2);
        expect(script).toContain('[255,128,0]'); // 0.5 × 255 = 127.5 rounds up
        expect(script).toContain('[0,51,255]');
    });
});
