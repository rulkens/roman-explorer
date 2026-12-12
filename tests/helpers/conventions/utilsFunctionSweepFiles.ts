/** Every `utils/` file in every package: the files under the "at most one function, named for the file" sweeps. */
import { dirsNamed } from './dirsNamed';
import { packageDirs } from './packageDirs';
import { walkFiles } from './walkFiles';

export const utilsFiles: readonly string[] = [
    ...packageDirs('src'),
    ...packageDirs('scripts'),
].flatMap((root) => dirsNamed(root, 'utils').flatMap((dir) => walkFiles(dir, ['.ts'])));

/** Every `@types/` file in every package. */
export const typeFiles: readonly string[] = packageDirs('src').flatMap((root) =>
    dirsNamed(root, '@types').flatMap((dir) => walkFiles(dir, ['.ts'])),
);
