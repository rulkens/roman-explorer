import { describe, expect, it } from 'vitest';
import { exportProgressText } from '../../../src/utils/mosaic/export/view/exportProgressText';

// Every coadd is built to the export's level before the first tile, so the line counts coadds while they
// build and only then tiles: it never drops back from a percent to preparing.
describe('exportProgressText', () => {
    it('counts the coadds ready while they build', () => {
        expect(exportProgressText({ ready: 2, coadds: 6, done: 0, total: 4 })).toBe(
            'Preparing data · 2 of 6',
        );
    });

    it('then the tiles read back as a percent', () => {
        expect(exportProgressText({ ready: 6, coadds: 6, done: 1, total: 4 })).toBe(
            'Exporting · 25%',
        );
        expect(exportProgressText({ ready: 6, coadds: 6, done: 4, total: 4 })).toBe(
            'Exporting · 100%',
        );
    });
});
