import type { LevelSource } from '../levels/LevelSource';
import type { MosaicOverlay } from '../overlay/MosaicOverlay';
import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/**
 * The services sagas reach, provided through the saga context: the cache and the level source by store.ts,
 * the adapter and the overlay by SkyViewContainer once Aladin is up. `mosaicOverlay` is null without WebGPU
 * or after a lost device; `levelSource` is null outside the dev server, which alone serves `/levels`.
 */
export type SagaContext = {
    skyAdapter: SkyAdapter;
    skycellCache: SkycellCache;
    mosaicOverlay: MosaicOverlay | null;
    levelSource: LevelSource | null;
};
