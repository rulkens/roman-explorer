import { afterEach, describe, expect, it, vi } from 'vitest';
import { FORMAT_LABELS } from '../../src/components/AreaPanel/ExportSection/ExportForm/ExportForm.constants';
import { createExportFiles } from '../../src/services/exportFiles/createExportFiles';
import { FakeDirectory, type FakeFile } from './fileSystemAccessFake';

const bytes = (...values: number[]) => Uint8Array.from(values);

function pickFolder(parent: FakeDirectory) {
    vi.stubGlobal('showDirectoryPicker', async () => parent);
    return createExportFiles().pick('tiffSet', 'roman_x');
}

function pickFile(parent: FakeDirectory) {
    vi.stubGlobal('showSaveFilePicker', async () => parent.savePick('roman_x.psb'));
    return createExportFiles().pick('psb', 'roman_x');
}

describe('the export file target', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('abort removes the tiffSet folder the target created', async () => {
        const parent = new FakeDirectory();
        parent.file('notes.txt', bytes(7, 8));
        const target = (await pickFolder(parent))!;
        expect(target.name).toBe('roman_x');
        const red = await target.open('roman_x_red.tif', 8);
        await target.open('roman_x_composite.tif', 4);
        await red.writeAt(2, bytes(1, 2, 3));
        await target.abort();
        expect([...parent.entries.keys()]).toEqual(['notes.txt']);
        expect((parent.entries.get('notes.txt') as FakeFile).bytes).toEqual(bytes(7, 8));
    });

    it('a taken folder name gets the next free suffix and abort removes only the new folder', async () => {
        const parent = new FakeDirectory();
        parent.dir('roman_x').file('a.tif', bytes(1));
        parent.dir('roman_x (2)').file('b.tif', bytes(2));
        const target = (await pickFolder(parent))!;
        expect(target.name).toBe('roman_x (3)');
        expect(parent.entries.has('roman_x (3)')).toBe(true);
        const sink = await target.open('a.tif', 4);
        await sink.writeAt(0, bytes(9, 9));
        await target.abort();
        expect([...parent.entries.keys()]).toEqual(['roman_x', 'roman_x (2)']);
        const fileIn = (folder: string, name: string) =>
            ((parent.entries.get(folder) as FakeDirectory).entries.get(name) as FakeFile).bytes;
        expect(fileIn('roman_x', 'a.tif')).toEqual(bytes(1));
        expect(fileIn('roman_x (2)', 'b.tif')).toEqual(bytes(2));
    });

    it('abort removes a PSB the picker created empty', async () => {
        const parent = new FakeDirectory();
        const target = (await pickFile(parent))!;
        const sink = await target.open('roman_x.psb', 20);
        await sink.writeAt(4, bytes(99, 99));
        await target.abort();
        expect(parent.entries.size).toBe(0);
    });

    it('pick resolves null when the picker is dismissed', async () => {
        const refuse = (name: string) => async () => {
            throw new DOMException('picker', name);
        };
        vi.stubGlobal('showDirectoryPicker', refuse('AbortError'));
        expect(await createExportFiles().pick('tiffSet', 'roman_x')).toBeNull();
        // The boundary: any other refusal is a real failure and still rejects.
        vi.stubGlobal('showDirectoryPicker', refuse('NotAllowedError'));
        await expect(createExportFiles().pick('tiffSet', 'roman_x')).rejects.toThrow('picker');
    });

    // The option names what the person gets, decided by the same detection that picks the target.
    it('the TIFF set option reads as a folder where one is picked, as a zip where it downloads', () => {
        const tiffSetLabel = () => {
            const { deliveries } = createExportFiles();
            return FORMAT_LABELS.tiffSet[deliveries.tiffSet];
        };
        expect(tiffSetLabel()).toBe('TIFF set (.zip)');
        vi.stubGlobal('showDirectoryPicker', async () => new FakeDirectory());
        expect(tiffSetLabel()).toBe('TIFF folder');
    });
});
