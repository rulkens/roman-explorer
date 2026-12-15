import type { Shard } from './Shard';

/**
 * The region names a CLI was asked for (all when none) and its shard.
 * Parsed from the command line by `parseBuildArgs`.
 */
export type BuildArgs = { wanted: Set<string>; shard?: Shard };
