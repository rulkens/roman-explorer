import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { RECIPE_EXTENSION, RECIPE_TEMP_SUFFIX } from './recipes.constants';

/** Recipes as `<id>.json` files in `root`; callers validate `id` before it reaches a path. */
export function createRecipeFileStore(root: string) {
    const fileOf = (id: string) => join(root, `${id}${RECIPE_EXTENSION}`);
    return {
        /** Every file's parsed JSON; a file that does not parse is reported to `onSkip` and left out. */
        async list(onSkip: (file: string, reason: string) => void): Promise<unknown[]> {
            const names = await readdir(root).catch(() => [] as string[]);
            const recipes: unknown[] = [];
            for (const name of names.filter((n) => n.endsWith(RECIPE_EXTENSION)).sort()) {
                try {
                    recipes.push(JSON.parse(await readFile(join(root, name), 'utf8')));
                } catch (error) {
                    onSkip(name, error instanceof Error ? error.message : String(error));
                }
            }
            return recipes;
        },
        /** Temp file then rename, so a reader never sees half a recipe. */
        async write(id: string, text: string): Promise<void> {
            await mkdir(root, { recursive: true });
            const temp = `${fileOf(id)}${RECIPE_TEMP_SUFFIX}`;
            await writeFile(temp, text);
            await rename(temp, fileOf(id));
        },
        remove: (id: string) => rm(fileOf(id), { force: true }),
    };
}
