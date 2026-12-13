import type { LevelSource } from '../levels/LevelSource';
import type { MosaicOverlay } from '../overlay/MosaicOverlay';
import type { RecipeFiles } from '../recipe/RecipeFiles';
import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/**
 * The services sagas reach through the saga context.
 * store.ts provides the cache, the level source and the recipe files; SkyViewContainer adds
 * the adapter and the overlay once Aladin is up.
 * `mosaicOverlay` is null without WebGPU or after a lost device.
 * `levelSource` and `recipeFiles` are null outside the dev server, which alone serves `/levels`
 * and `/recipes`.
 */
export type SagaContext = {
    skyAdapter: SkyAdapter;
    skycellCache: SkycellCache;
    mosaicOverlay: MosaicOverlay | null;
    levelSource: LevelSource | null;
    recipeFiles: RecipeFiles | null;
};
