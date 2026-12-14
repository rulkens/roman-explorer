import { expect, test } from 'vitest';
import { levelsCacheRoot } from '../../../src/devServer/levels/cache/levelsCacheRoot';

test('levelsCacheRoot puts the cache beside .git, the main checkout, not in a worktree', () => {
    expect(levelsCacheRoot('/repo/.git')).toBe('/repo/.data-cache/levels');
});
