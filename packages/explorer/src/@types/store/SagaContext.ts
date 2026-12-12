import type { RecipeFiles } from '../recipe/RecipeFiles';
import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/**
 * The services sagas reach, provided through the saga context: the cache and recipe files by
 * store.ts, the adapter by SkyViewContainer once Aladin is up. Recipe files are null outside dev,
 * where no server keeps them.
 */
export type SagaContext = {
    skyAdapter: SkyAdapter;
    skycellCache: SkycellCache;
    recipeFiles: RecipeFiles | null;
};
