/**
 * One of `count` disjoint shares of a work list: item i belongs to it when i % count === index.
 * Parsed from `--shard=<index>/<count>` so several processes can split one build.
 */
export type Shard = { index: number; count: number };
