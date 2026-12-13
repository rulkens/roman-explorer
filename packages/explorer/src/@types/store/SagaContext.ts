import type { SkyAdapter } from '../sky/SkyAdapter';
import type { SkycellCache } from '../skycells/SkycellCache';

/**
 * The services sagas reach through the saga context.
 * The cache is set by store.ts; the adapter by SkyViewContainer once Aladin is up.
 */
export type SagaContext = { skyAdapter: SkyAdapter; skycellCache: SkycellCache };
