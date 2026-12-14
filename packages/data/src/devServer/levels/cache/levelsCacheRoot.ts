import { dirname, join } from 'node:path';
import { LEVELS_CACHE_DIR } from '../levels.constants';

/** The levels cache of the main checkout: the parent of `git rev-parse --git-common-dir`, so every worktree shares it. */
export function levelsCacheRoot(gitCommonDir: string): string {
    return join(dirname(gitCommonDir), LEVELS_CACHE_DIR);
}
