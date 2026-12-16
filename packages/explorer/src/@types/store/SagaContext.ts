import type { BuildProgressSource } from '../levels/build/BuildProgressSource';
import type { LevelSource } from '../levels/LevelSource';
import type { ExportFiles } from '../mosaic/export/files/ExportFiles';
import type { TileReader } from '../mosaic/export/TileReader';
import type { MosaicOverlay } from '../overlay/MosaicOverlay';
import type { ProcessingRecipeFiles } from '../processingRecipe/ProcessingRecipeFiles';
import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/**
 * The services sagas reach through the saga context.
 * store.ts provides the cache, the level source, the build progress source and the processing recipe files;
 * SkyViewContainer adds the adapter and the overlay once Aladin is up.
 * `mosaicOverlay` is null without WebGPU or after a lost device.
 * `levelSource`, `buildProgressSource` and `processingRecipeFiles` are null outside the dev server, which
 * alone serves `/levels` and `/processing-recipes`.
 * `exportFiles` and `openTileReader` are null unless EXPORT_SUPPORTED (store/export/export.constants.ts).
 */
export type SagaContext = {
    skyAdapter: SkyAdapter;
    skycellCache: SkycellCache;
    mosaicOverlay: MosaicOverlay | null;
    levelSource: LevelSource | null;
    buildProgressSource: BuildProgressSource | null;
    processingRecipeFiles: ProcessingRecipeFiles | null;
    exportFiles: ExportFiles | null;
    openTileReader: (() => Promise<TileReader>) | null;
};
