/** The skycells fetched so far: a Resource held in `resources/skycellCache`, never in the store. */
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/** `fetchedRanges` are inclusive ranges of order-HP_ORDER healpix cells already requested. */
export type SkycellCache = { byName: Map<string, Skycell>; fetchedRanges: [number, number][] };
