/**
 * Builds L3–L5 of the coadds the `regions.json` regions cover into the shared level cache, so a big
 * selection there draws our own pyramid. `npm run build-previews -- "Fornax A"` builds the named
 * regions; no name builds all. `--shard=k/n` builds only every n-th pair (offset k), so n processes
 * can share the work. A coadd whose set already holds L3 is skipped, so a rerun carries on.
 * Order: `build-previews`, then `build-index`, then `npm run seed`: the seed records only what is on disk.
 */
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import type { LevelStore } from './@types/devServer/LevelStore';
import type { Shard } from './@types/skycells/Shard';
import type { BuildLogger } from './@types/devServer/BuildLogger';
import { INVENTORY, REGIONS } from './buildIndex.constants';
import { buildCoaddLevels } from './devServer/levels/buildCoaddLevels';
import { createHttpRangeReader } from './devServer/levels/httpRangeReader';
import { createLimiter } from './devServer/levels/createLimiter';
import { BUILD_LIMIT, GIT_COMMON_DIR_ARGS } from './devServer/levels/levels.constants';
import { levelsCacheRoot } from './devServer/levels/levelsCacheRoot';
import { createLevelStore } from './devServer/levels/levelStore';
import { readInventory } from './readInventory';
import { PREVIEW_FINEST_LEVEL } from './utils/levels/levels.constants';
import { groupSkycells } from './utils/skycells/groupSkycells';
import { parseRegions } from './utils/skycells/parseRegions';
import { parseShard } from './utils/skycells/parseShard';
import { regionOf } from './utils/skycells/regionOf';

/** L0–L2 are built anyway (the histogram reads L2) but held in memory only, never written to be deleted. */
function previewWrites(store: LevelStore): LevelStore {
    return {
        ...store,
        write: (manifest, chunks, edges) =>
            store.write(
                manifest,
                chunks.filter((chunk) => chunk.key.level >= PREVIEW_FINEST_LEVEL),
                edges,
            ),
    };
}

const regions = parseRegions(JSON.parse(await readFile(REGIONS, 'utf8')));
const args = process.argv.slice(2);
const shardArg = args.find((arg) => arg.startsWith('--shard='));
const asked = args.filter((arg) => arg !== shardArg);
let shard: Shard | undefined;
try {
    shard = shardArg ? parseShard(shardArg.slice('--shard='.length)) : undefined;
} catch (error) {
    console.error(`${error instanceof Error ? error.message : error}`);
    process.exit(1);
}
const unknown = asked.filter((name) => !regions.some((region) => region.name === name));
if (unknown.length) {
    console.error(`unknown region ${unknown.map((name) => `"${name}"`).join(', ')}; regions:`);
    for (const region of regions) console.error(`  ${region.name}`);
    process.exit(1);
}
const wanted = new Set(asked.length ? asked : regions.map((region) => region.name));

const root = levelsCacheRoot(execFileSync('git', GIT_COMMON_DIR_ARGS, { encoding: 'utf8' }).trim());
const store = createLevelStore(root);
const previewStore = previewWrites(store);
// The store, not D1, is the record of which pairs are done: the seed copies it from here.
const previewed = await store.coaddsWithLevel(PREVIEW_FINEST_LEVEL);
const { rows } = await readInventory(INVENTORY);
const { skycells } = groupSkycells(rows, regions, previewed);

const inRegions = skycells
    .filter((cell) => wanted.has(regionOf(cell.corners, regions)?.name ?? ''))
    .flatMap((cell) => cell.filters);
const todo = inRegions
    .filter((pair) => !previewed.has(pair.fileSetName))
    .filter((_, i) => !shard || i % shard.count === shard.index);
const shardNote = shard ? ` (shard ${shard.index}/${shard.count})` : '';
console.log(
    `build-previews: ${todo.length} coadds to build in ${[...wanted].join(', ')}${shardNote}`,
);

const reader = createHttpRangeReader();
const logger: BuildLogger = {
    info: (message) => console.log(message),
    warn: (message) => console.warn(message),
};
const silent = { stage: () => {}, read: () => {} };
const limited = createLimiter(BUILD_LIMIT);
let built = 0;
let failed = 0;
await Promise.all(
    todo.map(({ program, fileSetName }) =>
        limited(async () => {
            try {
                await buildCoaddLevels(
                    { program, fileSetName },
                    reader,
                    previewStore,
                    logger,
                    silent,
                );
                built++;
                console.log(`built ${fileSetName} (${built + failed}/${todo.length})`);
            } catch (error) {
                failed++; // it stays striped; the next run tries it again
                console.error(
                    `failed ${fileSetName}: ${error instanceof Error ? error.message : error}`,
                );
            }
        }),
    ),
);
console.log(`built ${built}, failed ${failed}, already there ${inRegions.length - todo.length}`);
