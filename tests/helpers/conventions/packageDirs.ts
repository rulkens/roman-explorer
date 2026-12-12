/** `packages/<pkg>/<sub>` for every workspace package that has that folder. */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function packageDirs(sub: string): string[] {
    return readdirSync('packages')
        .map((pkg) => join('packages', pkg, sub))
        .filter((dir) => existsSync(dir));
}
