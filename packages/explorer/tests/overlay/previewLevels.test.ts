import { expect, test } from 'vitest';
import { previewLevels } from '../../src/services/mosaicOverlay/utils/previewLevels';

test("without its coadd's histogram a preview levels from its own sky", () => {
    const [sky, spread] = previewLevels(0.36, 1.6, null, 0.2);
    expect(sky).toBe(0.2);
    expect(previewLevels(0.36, 1.6, null, 0.5)).toEqual([0.5, spread]);
});

test('a preview over an empty histogram falls back', () => {
    const empty = { min: 0, max: 1, counts: [0, 0, 0] };
    expect(previewLevels(0.36, 1.6, empty, 0.2)).toEqual(previewLevels(0.36, 1.6, null, 0.2));
});
