import type { BuildArgs } from '../../@types/skycells/BuildArgs';
import type { Region } from '../../@types/skycells/Region';
import { parseBuildArgs } from '../../utils/skycells/parseBuildArgs';

/** The CLI's region and shard arguments; a bad one is printed and ends the process with 1. */
export function readBuildArgsOrExit(regions: Region[]): BuildArgs {
    try {
        return parseBuildArgs(process.argv.slice(2), regions);
    } catch (error) {
        console.error(`${error instanceof Error ? error.message : error}`);
        process.exit(1);
    }
}
