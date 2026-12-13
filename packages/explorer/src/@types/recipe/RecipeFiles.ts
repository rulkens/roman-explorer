import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';

/**
 * The client for the dev server's saved recipe files at `/recipes`.
 * `list` returns the entries unparsed; `loadedLibrary` validates them.
 * Each call rejects with fetch's own error when the server is unreachable, and with an Error
 * whose `cause` is the Response when it answers non-2xx.
 */
export type RecipeFiles = {
    list(): Promise<unknown[]>;
    put(recipe: Recipe): Promise<void>;
    remove(id: string): Promise<void>;
};
