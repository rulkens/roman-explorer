import { expect, test } from 'vitest';
import { toggleSkycell } from '../../src/utils/selection/click/toggleSkycell';

test('toggleSkycell adds an absent name and removes a present one, keeping order', () => {
    expect(toggleSkycell(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(toggleSkycell(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
});
