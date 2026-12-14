import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

/** Every file's size under `root`, summed; a missing root is 0. */
export async function cacheBytes(root: string): Promise<number> {
    const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
    const files = entries.filter((entry) => entry.isFile());
    const sizes = await Promise.all(files.map((f) => stat(join(f.parentPath, f.name))));
    return sizes.reduce((sum, { size }) => sum + size, 0);
}
