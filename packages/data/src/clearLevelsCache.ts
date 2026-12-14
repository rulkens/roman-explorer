import { rmSync } from 'node:fs';
import { gitCommonDir } from './devServer/levels/cache/gitCommonDir';
import { levelsCacheRoot } from './devServer/levels/cache/levelsCacheRoot';

const root = levelsCacheRoot(gitCommonDir());
rmSync(root, { recursive: true, force: true });
