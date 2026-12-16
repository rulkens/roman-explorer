import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createExportFiles } from '../../src/services/exportFiles/createExportFiles';
import { readZip } from '../mosaic/export/encoding/readZip';
import { FakeDirectory, type FakeFile } from './fileSystemAccessFake';

// Brave, Firefox and Safari have no folder or save picker: the export writes into the origin's private file
// system and hands the result over as a download. No picker is stubbed here, so every pick takes that path.
const bytes = (...values: number[]) => Uint8Array.from(values);

let root: FakeDirectory;
let clicked: { href: string; download: string }[];

beforeEach(() => {
    root = new FakeDirectory();
    clicked = [];
    vi.stubGlobal('navigator', { storage: { getDirectory: async () => root } });
    vi.stubGlobal('document', {
        createElement: () => {
            const anchor = { href: '', download: '', click: () => clicked.push(anchor) };
            return anchor;
        },
    });
});
afterEach(() => vi.unstubAllGlobals());

const exportsFolder = () => root.entries.get('exports') as FakeDirectory;
const stored = (name: string) => (exportsFolder().entries.get(name) as FakeFile).bytes;

describe('the download export target', () => {
    it('a TIFF set downloads as one stored zip of its files in a <baseName>/ folder, gaps as zeros', async () => {
        const target = (await createExportFiles().pick('tiffSet', 'roman_x'))!;
        expect(target.delivery).toBe('download');
        const tif = await target.open('roman_x_F062.tif', 6);
        const script = await target.open('roman_x.jsx', 3);
        await tif.writeAt(0, bytes(73, 73));
        await script.writeAt(0, bytes(1, 2, 3));
        await tif.writeAt(3, bytes(7, 8, 9));
        expect(await target.finish()).toEqual(['roman_x.zip']);

        expect(clicked.map(({ download }) => download)).toEqual(['roman_x.zip']);
        const zip = readZip(stored('roman_x.zip'));
        expect(zip.bad).toBeNull();
        expect(zip.files).toEqual({
            'roman_x/roman_x_F062.tif': [73, 73, 0, 7, 8, 9],
            'roman_x/roman_x.jsx': [1, 2, 3],
        });
    });

    it('a write behind an entry’s last one is refused: the CRC runs in order', async () => {
        const target = (await createExportFiles().pick('tiffSet', 'roman_x'))!;
        const tif = await target.open('roman_x_F062.tif', 6);
        await tif.writeAt(3, bytes(1));
        await expect(tif.writeAt(0, bytes(1))).rejects.toThrow();
        await target.abort();
    });

    it('a PSB downloads as the file itself', async () => {
        const target = (await createExportFiles().pick('psb', 'roman_x'))!;
        const psb = await target.open('roman_x.psb', 4);
        await psb.writeAt(1, bytes(5, 6));
        expect(await target.finish()).toEqual(['roman_x.psb']);
        expect(clicked.map(({ download }) => download)).toEqual(['roman_x.psb']);
        expect(stored('roman_x.psb')).toEqual(bytes(0, 5, 6, 0));
    });

    it('abort removes the private copy', async () => {
        const target = (await createExportFiles().pick('psb', 'roman_x'))!;
        await (await target.open('roman_x.psb', 4)).writeAt(0, bytes(1));
        await target.abort();
        expect(exportsFolder().entries.size).toBe(0);
        expect(clicked).toEqual([]);
    });

    // Chromium cancels a download whose file is removed under it, so a handed-over copy stays until the next pick.
    it('the next pick removes the last handed-over copy', async () => {
        const files = createExportFiles();
        const first = (await files.pick('psb', 'roman_a'))!;
        await first.open('roman_a.psb', 2);
        await first.finish();
        expect(exportsFolder().entries.has('roman_a.psb')).toBe(true);
        await files.pick('psb', 'roman_b');
        expect(exportsFolder().entries.has('roman_a.psb')).toBe(false);
    });
});
