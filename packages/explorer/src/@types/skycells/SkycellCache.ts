/** The skycells fetched so far: a Resource held in `services/skycellCache/`, never in the store. */
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Cache } from '../cache/Cache';

/** `fetchedRanges` are inclusive ranges of order-HP_ORDER healpix cells already requested. */
export type SkycellCache = { byName: Cache<string, Skycell>; fetchedRanges: Vec2[] };
