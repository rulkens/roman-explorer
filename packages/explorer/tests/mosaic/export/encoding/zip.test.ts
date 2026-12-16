import { crc32 as nodeCrc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { crc32 } from '../../../../src/utils/mosaic/export/encoding/zip/crc32';
import { zipDirectory } from '../../../../src/utils/mosaic/export/encoding/zip/zipDirectory';
import { zipLocalHeader } from '../../../../src/utils/mosaic/export/encoding/zip/zipLocalHeader';
import { readZip } from './readZip';

const MODIFIED = new Date(2026, 11, 16, 10, 30, 0);

describe('stored zip', () => {
    it('crc32 matches zlib and chains across pieces', () => {
        const data = Uint8Array.from({ length: 1000 }, (_, i) => (i * 37) & 255);
        expect(crc32(data)).toBe(nodeCrc32(data));
        expect(crc32(data.subarray(400), crc32(data.subarray(0, 400)))).toBe(nodeCrc32(data));
    });

    it('local headers, data and the directory read back as a zip64 archive', () => {
        const contents = [
            Uint8Array.from([1, 2, 3, 4, 5]),
            new Uint8Array(0),
            Uint8Array.from([9]),
        ];
        const names = ['roman_x_F062.tif', 'empty.jsx', 'roman_x_composite.tif'];
        const parts: Uint8Array[] = [];
        const entries = [];
        let at = 0;
        for (const [i, data] of contents.entries()) {
            const entry = {
                name: names[i],
                size: data.length,
                crc: crc32(data),
                offset: at,
                modified: MODIFIED,
            };
            const header = zipLocalHeader(entry);
            parts.push(header, data);
            entries.push(entry);
            at += header.length + data.length;
        }
        parts.push(zipDirectory(entries, at));
        const zip = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        parts.reduce((offset, p) => (zip.set(p, offset), offset + p.length), 0);

        const read = readZip(zip);
        expect(read.bad).toBeNull();
        expect(read.files).toEqual({
            'roman_x_F062.tif': [1, 2, 3, 4, 5],
            'empty.jsx': [],
            'roman_x_composite.tif': [9],
        });
    });
});
