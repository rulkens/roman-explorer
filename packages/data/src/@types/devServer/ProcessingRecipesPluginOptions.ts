/**
 * Options of the dev server's `/processing-recipes` plugin: the folder saved processing recipes live in.
 * Tests swap in a temp folder; the dev server uses the default.
 */
export type ProcessingRecipesPluginOptions = { root?: string };
