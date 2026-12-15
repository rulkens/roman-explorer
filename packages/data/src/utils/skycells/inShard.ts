import type { Shard } from '../../@types/skycells/Shard';

/** An `Array.filter` predicate keeping the shard's share by index (all when unsharded). */
export const inShard =
    (shard: Shard | undefined) =>
    (_item: unknown, i: number): boolean =>
        !shard || i % shard.count === shard.index;
