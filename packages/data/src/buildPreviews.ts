/**
 * Builds L3–L5 of the coadds the `regions.json` regions cover into the shared level cache, so a big
 * selection there draws our own pyramid. `npm run build-previews -- "Fornax A"` builds the named
 * regions; no name builds all. `--shard=k/n` builds only every n-th pair (offset k), so n processes
 * can share the work. A pair is skipped when its set holds L3 and was built from the visits its region's
 * rule now plans (`sameVisits`), so a rerun carries on, and a crawl that adds a visit restacks that pair.
 * Order: `build-previews`, then `build-index`, then `npm run seed`: the seed records only what is on disk.
 * After a LEVEL_MANIFEST_VERSION bump, run all three again: older sets read as absent until rebuilt.
 */
import { readFile } from 'node:fs/promises';
import type { Shard } from './@types/skycells/Shard';
import type { BuildLogger } from './@types/devServer/BuildLogger';
import { INVENTORY, REGIONS } from './buildIndex.constants';
import { buildCoaddLevels } from './devServer/levels/buildCoaddLevels';
import { createHttpRangeReader } from './devServer/levels/httpRangeReader';
import { createLimiter } from './devServer/levels/createLimiter';
import { BUILD_LIMIT, VISIT_BUDGET } from './devServer/levels/levels.constants';
import { gitCommonDir } from './devServer/levels/cache/gitCommonDir';
import { levelsCacheRoot } from './devServer/levels/cache/levelsCacheRoot';
import { createLevelStore } from './devServer/levels/levelStore';
import { readInventory } from './readInventory';
import { PREVIEW_FINEST_LEVEL } from './utils/levels/levels.constants';
import { sameVisits } from './utils/levels/sameVisits';
import { groupSkycells } from './utils/skycells/groupSkycells';
import { parseRegions } from './utils/skycells/parseRegions';
import { parseShard } from './utils/skycells/parseShard';
import { regionOf } from './utils/skycells/regionOf';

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

const root = levelsCacheRoot(gitCommonDir());
const store = createLevelStore(root);
// The store, not D1, is the record of which pairs are done: the seed copies it from here.
const previewed = await store.coaddsWithLevel(PREVIEW_FINEST_LEVEL);
const { rows } = await readInventory(INVENTORY);
const { skycells, visits } = groupSkycells(rows, regions, previewed);

const inRegions = skycells
    .filter((cell) => wanted.has(regionOf(cell.corners, regions)?.name ?? ''))
    .flatMap((cell) => cell.filters);
const plannedOf = (fileSetName: string) => visits.get(fileSetName)!;
const current = await Promise.all(
    inRegions.map(async ({ fileSetName, hasPreview }) => {
        if (!hasPreview) return false;
        const manifest = await store.readManifest(fileSetName);
        const planned = plannedOf(fileSetName).map((visit) => visit.fileSetName);
        return manifest !== null && sameVisits(manifest.visits, planned);
    }),
);
const todo = inRegions
    .filter((_, i) => !current[i])
    .filter((_, i) => !shard || i % shard.count === shard.index);
const shardNote = shard ? ` (shard ${shard.index}/${shard.count})` : '';
console.log(
    `build-previews: ${todo.length} pairs to build in ${[...wanted].join(', ')}${shardNote}`,
);

const reader = createHttpRangeReader();
const logger: BuildLogger = console;
const silent = { stage: () => {}, read: () => {}, step: () => {} };
const limited = createLimiter(BUILD_LIMIT);
// Memory, not builds: a 15-visit pair holds as much as 15 one-visit ones (VISIT_BUDGET).
const visitBudget = createLimiter(VISIT_BUDGET);
let built = 0;
let failed = 0;
let restacked = 0;
await Promise.all(
    todo.map(({ fileSetName, hasPreview }) =>
        limited(async () => {
            try {
                const planned = plannedOf(fileSetName);
                await visitBudget(
                    () =>
                        buildCoaddLevels(
                            planned,
                            reader,
                            store,
                            logger,
                            silent,
                            PREVIEW_FINEST_LEVEL,
                        ),
                    planned.length,
                );
                built++;
                if (hasPreview) restacked++;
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
const already = current.filter(Boolean).length;
console.log(`built ${built}, failed ${failed}, already there ${already} (restacked ${restacked})`);
