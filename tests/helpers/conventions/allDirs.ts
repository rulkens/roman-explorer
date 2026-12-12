/** `root` and every folder under it, repo-relative, skipping node_modules. */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export function allDirs(root: string): string[] {
    const children = readdirSync(root, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
        .flatMap((entry) => allDirs(join(root, entry.name)));
    return [root, ...children];
}
