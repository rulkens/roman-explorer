import { describe, expect, it } from 'vitest';
import { PRESETS } from '../../src/store/processingRecipe/processingRecipe.constants';
import { loadedLibrary } from '../../src/utils/processingRecipe/loadedLibrary';

const copy = (name: string, updatedAt: string) => ({
    ...PRESETS['spread-hues'],
    id: 'mine-1',
    name,
    updatedAt,
});
const older = copy('Older', '2026-01-01T00:00:00.000Z');
const newer = copy('Newer', '2026-02-01T00:00:00.000Z');

describe('loadedLibrary', () => {
    it('the newer copy of an id wins, whichever store holds it', () => {
        const inBrowser = loadedLibrary({ 'mine-1': newer }, [older], null);
        const onDisk = loadedLibrary({ 'mine-1': older }, [newer], null);
        expect(inBrowser.saved['mine-1'].name).toBe('Newer');
        expect(onDisk.saved['mine-1'].name).toBe('Newer');
    });
});
