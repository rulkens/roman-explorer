import { describe, expect, it } from 'vitest';
import { exportProgressText } from '../../../src/utils/mosaic/export/view/exportProgressText';

// A small export is a few tiles, and the dev server builds a missing level inside the first tile of each
// filter: counted tiles alone held the line at 0% for the whole build.
describe('exportProgressText', () => {
    it('a level build under way reads as preparing, not as a frozen percent', () => {
        expect(exportProgressText(0, 4, true)).toBe('Preparing data…');
    });

    it('otherwise the tiles read back as a percent, then the save', () => {
        expect(exportProgressText(1, 4, false)).toBe('Exporting · 25%');
        expect(exportProgressText(4, 4, false)).toBe('Saving files');
    });
});
