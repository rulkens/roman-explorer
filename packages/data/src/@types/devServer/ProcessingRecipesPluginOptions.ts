/**
 * Options of the dev server's `/recipes` plugin: the folder saved recipes live in.
 * Tests swap in a temp folder; the dev server uses the default.
 */
export type ProcessingRecipesPluginOptions = { root?: string };
