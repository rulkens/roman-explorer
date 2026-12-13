import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';

/**
 * The client for the dev server's saved processing recipe files at `/processing-recipes`.
 * `list` returns the entries unparsed; `loadedLibrary` validates them.
 * Each call rejects with fetch's own error when the server is unreachable, and with an Error
 * whose `cause` is the Response when it answers non-2xx.
 */
export type ProcessingRecipeFiles = {
    list(): Promise<unknown[]>;
    put(processingRecipe: ProcessingRecipe): Promise<void>;
    remove(id: string): Promise<void>;
};
