import type { Shard } from '../../@types/skycells/Shard';

/** Parses `<k>/<n>` (0 <= k < n), throwing on anything else. */
export function parseShard(arg: string): Shard {
    const match = /^(\d+)\/(\d+)$/.exec(arg);
    const index = Number(match?.[1]);
    const count = Number(match?.[2]);
    if (!match || count < 1 || index >= count) {
        throw new Error(`bad shard "${arg}": expected <k>/<n> with 0 <= k < n`);
    }
    return { index, count };
}
