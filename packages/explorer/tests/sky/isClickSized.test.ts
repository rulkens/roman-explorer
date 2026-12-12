import { expect, test } from 'vitest';
import { isClickSized } from '../../src/services/skyAdapter/utils/isClickSized';

test('a box is a click only when both sides are under the minimum', () => {
    expect(isClickSized({ x: 0, y: 0, w: 3, h: 2 }, 4)).toBe(true);
    expect(isClickSized({ x: 0, y: 0, w: 0, h: 0 }, 4)).toBe(true);
    // A thin sliver is a deliberate drag along one axis.
    expect(isClickSized({ x: 0, y: 0, w: 3, h: 40 }, 4)).toBe(false);
    expect(isClickSized({ x: 0, y: 0, w: 4, h: 4 }, 4)).toBe(false);
});
