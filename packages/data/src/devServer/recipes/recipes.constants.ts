export const RECIPES_ROUTE_PREFIX = 'recipes';
/** `[a-z0-9-]` has no `.` or `/`, so a matching id can never climb out of the recipes folder. */
export const RECIPE_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
/** Relative to this folder: `packages/data/recipes/saved`, gitignored. */
export const RECIPES_ROOT_URL = '../../../recipes/saved';
export const RECIPE_EXTENSION = '.json';
export const RECIPE_TEMP_SUFFIX = '.tmp';
/** A runaway PUT must not fill memory; a real recipe is a few KB. */
export const MAX_BODY_BYTES = 1_000_000;
