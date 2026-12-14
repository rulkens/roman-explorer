import { execFileSync } from 'node:child_process';
import { readdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { GIT_COMMON_DIR_ARGS, LEVELS_CACHE_DIR } from './levels.constants';

/** The levels cache of the main checkout: the parent of `git rev-parse --git-common-dir`, so every worktree shares it. */
export function levelsCacheRoot(gitCommonDir: string): string {
    return join(dirname(gitCommonDir), LEVELS_CACHE_DIR);
}

export function gitCommonDir(): string {
    return execFileSync('git', GIT_COMMON_DIR_ARGS, { encoding: 'utf8' }).trim();
}

/** Every file's size under `root`, summed; a missing root is 0. */
export async function cacheBytes(root: string): Promise<number> {
    const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
    const files = entries.filter((entry) => entry.isFile());
    const sizes = await Promise.all(files.map((f) => stat(join(f.parentPath, f.name))));
    return sizes.reduce((sum, { size }) => sum + size, 0);
}
