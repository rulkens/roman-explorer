import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gitCommonDir } from '../../../packages/data/src/devServer/levels/cache/gitCommonDir';
import type { PressField } from '../@types/PressField';
import { REFS_DIR } from '../pressBench.constants';

/** The field's reference JPEG in the shared cache, downloaded on first use; throws when its sha256 differs. */
export async function ensureRef({ id, url, sha256 }: PressField): Promise<string> {
    const path = join(dirname(gitCommonDir()), REFS_DIR, `${id}.jpg`);
    if (!existsSync(path)) {
        console.log(`${id}: downloading ${url}`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`${id}: ${url} answered ${response.status}`);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, new Uint8Array(await response.arrayBuffer()));
    }
    const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (actual !== sha256)
        throw new Error(
            `${id}: ${path} has sha256 ${actual}, the manifest pins ${sha256}: delete it or update the manifest`,
        );
    return path;
}
