/**
 * Every folder called `name` under `root`, at any depth, repo-relative. Role folders (`@types/`,
 * `utils/`) sit at several depths once code is grouped by concern, so a sweep that trusts one
 * fixed path misses most of them. A matched folder is not searched further; the caller's
 * `walkFiles` covers what is inside it.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export function dirsNamed(root: string, name: string): string[] {
    return readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
        .flatMap((entry) => {
            const path = join(root, entry.name);
            return entry.name === name ? [path] : dirsNamed(path, name);
        });
}
