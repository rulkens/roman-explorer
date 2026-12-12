import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/** The services sagas reach, provided through the saga context: the cache by store.ts, the adapter by SkyViewContainer once Aladin is up. */
export type SagaContext = { skyAdapter: SkyAdapter; skycellCache: SkycellCache };
