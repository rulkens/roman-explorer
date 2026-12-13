import { expect, test, vi } from 'vitest';
import { levelsPlugin } from '../../src/devServer/levels/levelsPlugin';

vi.mock('node:child_process', () => ({
    execFileSync: () => {
        throw new Error('git: command not found');
    },
}));

test('the plugin loads without git: only the dev server asks git where the cache is', () => {
    expect(() => levelsPlugin()).not.toThrow();
});
