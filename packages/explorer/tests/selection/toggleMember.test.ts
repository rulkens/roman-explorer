import { expect, test } from 'vitest';
import { toggleMember } from '../../src/utils/selection/click/toggleMember';

test('toggleMember adds an absent member and removes a present one, keeping order', () => {
    expect(toggleMember(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(toggleMember(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
});
