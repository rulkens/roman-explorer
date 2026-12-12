import { expect, test } from 'vitest';
import { viewRadius } from '../../src/utils/sky/viewRadius';

test('viewRadius is half the diagonal of a fov-wide, aspect-high view', () => {
    expect(viewRadius(6, 0.75)).toBeCloseTo(3.75, 10); // hypot(6, 4.5) / 2
});
