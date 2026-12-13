import { expect, test } from 'vitest';
import { parseSRegion } from '../../src/utils/skycells/parseSRegion';

test('parseSRegion parses the double-space MAST polygon', () => {
    const region =
        'POLYGON ICRS  81.121076164 -69.850979606 81.126014026 -69.774667517 80.905222140 -69.772811437 80.899491558 -69.849116012';
    expect(parseSRegion(region)).toEqual([
        [81.121076, -69.85098],
        [81.126014, -69.774668],
        [80.905222, -69.772811],
        [80.899492, -69.849116],
    ]);
});

test('parseSRegion returns null for a region that is not a polygon', () => {
    expect(parseSRegion('CIRCLE ICRS 81 -69 0.1')).toBeNull();
});
