import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
    PROCESSING_RECIPE_EXTENSION,
    PROCESSING_RECIPE_TEMP_SUFFIX,
} from './processingRecipes.constants';

/** Processing recipes as `<id>.json` files in `root`; callers validate `id` before it reaches a path. */
export function createProcessingRecipeFileStore(root: string) {
    const fileOf = (id: string) => join(root, `${id}${PROCESSING_RECIPE_EXTENSION}`);
    return {
        /** Every file's parsed JSON; a file that does not parse is reported to `onSkip` and left out. */
        async list(onSkip: (file: string, reason: string) => void): Promise<unknown[]> {
            const names = await readdir(root).catch(() => [] as string[]);
            const processingRecipes: unknown[] = [];
            for (const name of names
                .filter((n) => n.endsWith(PROCESSING_RECIPE_EXTENSION))
                .sort()) {
                try {
                    processingRecipes.push(JSON.parse(await readFile(join(root, name), 'utf8')));
                } catch (error) {
                    onSkip(name, error instanceof Error ? error.message : String(error));
                }
            }
            return processingRecipes;
        },
        /** Temp file then rename, so a reader never sees half a processing recipe. */
        async write(id: string, text: string): Promise<void> {
            await mkdir(root, { recursive: true });
            const temp = `${fileOf(id)}${PROCESSING_RECIPE_TEMP_SUFFIX}`;
            await writeFile(temp, text);
            await rename(temp, fileOf(id));
        },
        remove: (id: string) => rm(fileOf(id), { force: true }),
    };
}
