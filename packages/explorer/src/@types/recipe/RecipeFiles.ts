import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';

/**
 * The dev server's saved recipes (`/recipes`). Each call rejects with fetch's own error when the
 * server is unreachable, and with an Error whose `cause` is the Response when it answers non-2xx.
 */
export type RecipeFiles = {
    list(): Promise<unknown[]>;
    put(recipe: Recipe): Promise<void>;
    remove(id: string): Promise<void>;
};
