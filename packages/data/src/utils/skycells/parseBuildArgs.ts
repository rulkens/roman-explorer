import type { BuildArgs } from '../../@types/skycells/BuildArgs';
import type { Region } from '../../@types/skycells/Region';
import { SHARD_FLAG } from '../../skycells.constants';
import { parseShard } from './parseShard';

/** Throws an Error naming every unknown region and listing the known ones, or naming a bad `--shard=`. */
export function parseBuildArgs(args: string[], regions: Region[]): BuildArgs {
    const shardArg = args.find((arg) => arg.startsWith(SHARD_FLAG));
    const asked = args.filter((arg) => arg !== shardArg);
    const shard = shardArg ? parseShard(shardArg.slice(SHARD_FLAG.length)) : undefined;
    const unknown = asked.filter((name) => !regions.some((region) => region.name === name));
    if (unknown.length) {
        const names = regions.map((region) => `  ${region.name}`).join('\n');
        throw new Error(
            `unknown region ${unknown.map((name) => `"${name}"`).join(', ')}; regions:\n${names}`,
        );
    }
    return { wanted: new Set(asked.length ? asked : regions.map((region) => region.name)), shard };
}
