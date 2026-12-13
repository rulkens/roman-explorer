import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { GIT_COMMON_DIR_ARGS } from './devServer/levels/levels.constants';
import { levelsCacheRoot } from './devServer/levels/levelsCacheRoot';

const root = levelsCacheRoot(execFileSync('git', GIT_COMMON_DIR_ARGS, { encoding: 'utf8' }).trim());
if (process.argv.includes('--dry-run')) console.log(root);
else rmSync(root, { recursive: true, force: true });
