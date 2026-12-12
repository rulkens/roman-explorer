import { expect, test } from 'vitest';
import { pixelFilterCounts } from '../../src/utils/coverage/pixelFilterCounts';

test('pixelFilterCounts counts distinct filters over overlapping skycells', () => {
    const counts = pixelFilterCounts([
        { pixels: [1, 2], filters: ['F087', 'F106'] },
        { pixels: [2, 3], filters: ['F106', 'F129'] },
    ]);
    expect(counts.get(1)).toBe(2);
    expect(counts.get(2)).toBe(3); // F106 counted once
    expect(counts.get(3)).toBe(2);
});
