/**
 * Measures the detector-to-detector scale of every stacked pair in the given regions (no name: all):
 * `npm run measure-gains -- Orion --shard=k/n`. Each pair's visits are sampled raw, and every two
 * visits give edges (`pairObservations`), appended as one line per pair to
 * `build/gains/observations-<k>of<n>.jsonl` (`observations.jsonl` unsharded). A rerun skips the pairs
 * the file holds, and a file measured with other constants is refused. Then `npm run solve-gains`.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { INVENTORY, GAINS_DIR } from './buildIndex.constants';
import { createHttpRangeReader } from './devServer/levels/httpRangeReader';
import { createLimiter } from './devServer/levels/createLimiter';
import { BUILD_LIMIT, VISIT_BUDGET } from './devServer/levels/levels.constants';
import { readVisitBlocks } from './devServer/visits/readVisitBlocks';
import { readVisitPlan } from './devServer/visits/readVisitPlan';
import { verifyVisitBlock } from './devServer/visits/verifyVisitBlock';
import { visitScience } from './devServer/visits/visitScience';
import { GAIN_MEASURE_CONSTANTS } from './utils/stack/gains/gains.constants';
import { pairObservations } from './utils/stack/gains/pairObservations';
import { parseObservations } from './utils/stack/gains/parseObservations';
import { SCIENCE_ARRAYS, SKY_MATCH_STRIDE } from './utils/stack/stack.constants';
import { skySamples } from './utils/stack/skySamples';
import { parseBuildArgs } from './utils/skycells/parseBuildArgs';
import { regionOf } from './utils/skycells/regionOf';

const { regions, skycells, visits } = await readVisitPlan(INVENTORY, new Set());
let wanted: ReturnType<typeof parseBuildArgs>['wanted'];
let shard: ReturnType<typeof parseBuildArgs>['shard'];
try {
    ({ wanted, shard } = parseBuildArgs(process.argv.slice(2), regions));
} catch (error) {
    console.error(`${error instanceof Error ? error.message : error}`);
    process.exit(1);
}

// Index over the filtered list, as build-previews shards it.
const stacked = skycells
    .filter((cell) => wanted.has(regionOf(cell.corners, regions)?.name ?? ''))
    .flatMap((cell) => cell.filters)
    .filter(({ fileSetName }) => visits.get(fileSetName)!.length > 1)
    .filter((_, i) => !shard || i % shard.count === shard.index);

mkdirSync(GAINS_DIR, { recursive: true });
const file = new URL(
    shard ? `observations-${shard.index}of${shard.count}.jsonl` : 'observations.jsonl',
    GAINS_DIR,
);
const constants = JSON.stringify(GAIN_MEASURE_CONSTANTS);
const done = new Set<string>();
if (existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    // A kill mid-write leaves a last line without its newline; cut it, or the next append joins onto it.
    if (!text.endsWith('\n')) writeFileSync(file, text.slice(0, text.lastIndexOf('\n') + 1));
    const held = parseObservations(text);
    if (held.constants !== constants) {
        console.error(
            `${file.pathname} was measured with other constants; delete it to measure again`,
        );
        process.exit(1);
    }
    for (const { pair } of held.pairs) done.add(pair);
} else appendFileSync(file, `${JSON.stringify({ constants: GAIN_MEASURE_CONSTANTS })}\n`);
const todo = stacked.filter(({ fileSetName }) => !done.has(fileSetName));
console.log(
    `measure-gains: ${todo.length} pairs to measure, ${done.size} already in ${file.pathname}`,
);

const reader = createHttpRangeReader();
const silent = { stage: () => {}, read: () => {}, step: () => {} };
const limited = createLimiter(BUILD_LIMIT);
// Memory, not jobs: a 15-visit pair holds as much as 15 one-visit ones (VISIT_BUDGET).
const visitBudget = createLimiter(VISIT_BUDGET);
const started = Date.now();
let [reading, measuring, finished, failed] = [0, 0, 0, 0];
await Promise.all(
    todo.map(({ fileSetName }) =>
        limited(async () => {
            try {
                const planned = visits.get(fileSetName)!;
                const observations = await visitBudget(async () => {
                    const t0 = Date.now();
                    const blocks = await readVisitBlocks(planned, reader, silent, SCIENCE_ARRAYS);
                    const t1 = Date.now();
                    const samples = blocks.map((visit) => {
                        for (const array of SCIENCE_ARRAYS) verifyVisitBlock(visit, array, console);
                        const { data, context, planes } = visitScience(visit);
                        return skySamples(data, context, planes, SKY_MATCH_STRIDE);
                    });
                    const edges = samples.flatMap((a, i) =>
                        samples
                            .slice(i + 1)
                            .flatMap((b, j) =>
                                pairObservations(
                                    a,
                                    blocks[i].tree.inputs,
                                    b,
                                    blocks[i + 1 + j].tree.inputs,
                                ),
                            ),
                    );
                    [reading, measuring] = [reading + t1 - t0, measuring + Date.now() - t1];
                    return edges;
                }, planned.length);
                appendFileSync(file, `${JSON.stringify({ pair: fileSetName, observations })}\n`);
                finished++;
                console.log(
                    `measured ${fileSetName} (${finished + failed}/${todo.length}), ${observations.length} edges, ${((Date.now() - started) / 1000).toFixed(0)} s`,
                );
            } catch (error) {
                failed++; // not in the file; the next run tries it again
                console.error(
                    `failed ${fileSetName}: ${error instanceof Error ? error.message : error}`,
                );
            }
        }),
    ),
);
const s = (ms: number) => (ms / 1000).toFixed(0);
console.log(
    `measured ${finished}, failed ${failed}: ${s(Date.now() - started)} s total, ${s(reading)} s reading, ${s(measuring)} s measuring (summed over pairs)`,
);
