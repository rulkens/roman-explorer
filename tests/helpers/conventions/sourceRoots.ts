/** Every folder the source conventions sweep: each package's `src` and `scripts`, plus the repo's `tools`. */
import { packageDirs } from './packageDirs';

export const sourceRoots: readonly string[] = [
    ...packageDirs('src'),
    ...packageDirs('scripts'),
    'tools',
];
