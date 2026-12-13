export const PROCESSING_RECIPES_ROUTE_PREFIX = 'processing-recipes';
/** `[a-z0-9-]` has no `.` or `/`, so a matching id can never climb out of the processing recipes folder. */
export const PROCESSING_RECIPE_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
/** Relative to this folder: `packages/data/processing-recipes/saved`, gitignored. */
export const PROCESSING_RECIPES_ROOT_URL = '../../../processing-recipes/saved';
export const PROCESSING_RECIPE_EXTENSION = '.json';
export const PROCESSING_RECIPE_TEMP_SUFFIX = '.tmp';
/** A runaway PUT must not fill memory; a real processing recipe is a few KB. */
export const MAX_BODY_BYTES = 1_000_000;
