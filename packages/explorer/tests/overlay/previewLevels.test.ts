import { expect, test } from 'vitest';
import { previewLevels } from '../../src/services/mosaicOverlay/utils/previewLevels';

test('a preview over an empty histogram falls back', () => {
    const empty = { min: 0, max: 1, counts: [0, 0, 0] };
    expect(previewLevels(0.36, 1.6, empty)).toEqual(previewLevels(0.36, 1.6, null));
});
