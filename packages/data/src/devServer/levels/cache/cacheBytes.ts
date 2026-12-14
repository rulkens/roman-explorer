import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { RETIRED_SUFFIX, TEMP_SUFFIX } from '../levels.constants';

/** A rejection handler for the walk: a path another server's swap removed meanwhile is absent, anything else throws. */
function absent(error: NodeJS.ErrnoException): undefined {
    if (error.code !== 'ENOENT') throw error;
}

async function setBytes(dir: string): Promise<number> {
    const entries =
        (await readdir(dir, { recursive: true, withFileTypes: true }).catch(absent)) ?? [];
    const files = entries.filter((entry) => entry.isFile());
    const sizes = await Promise.all(
        files.map((f) => stat(join(f.parentPath, f.name)).then(({ size }) => size, absent)),
    );
    return sizes.reduce<number>((sum, size) => sum + (size ?? 0), 0);
}

/**
 * Every set folder's file sizes under `root`, summed; a missing root is 0, an unreadable one rejects.
 * A write's temp and retired folders are skipped: they come and go mid-walk (`levelStore`'s `write`).
 */
export async function cacheBytes(root: string): Promise<number> {
    const entries = (await readdir(root, { withFileTypes: true }).catch(absent)) ?? [];
    const sets = entries.filter(
        ({ name }) => !name.includes(TEMP_SUFFIX) && !name.endsWith(RETIRED_SUFFIX),
    );
    const sizes = await Promise.all(
        sets.filter((entry) => entry.isDirectory()).map(({ name }) => setBytes(join(root, name))),
    );
    return sizes.reduce((sum, size) => sum + size, 0);
}
