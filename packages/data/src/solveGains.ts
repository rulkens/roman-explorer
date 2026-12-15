/**
 * Solves every `build/gains/*.jsonl` (`measure-gains`) into `detectorGains.json`, whose `id` is the first
 * 12 hex of the sha256 of its gains JSON, keys sorted. Prints each key's gain, and per key pair the
 * weighted-median ratio raw and after correction (the correction should leave 1). A gain past
 * GAIN_MAX_LOG_RATIO in |ln| (`implausibleGains`) is printed and the file is not written.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { GainObservation } from './@types/gains/GainObservation';
import { DETECTOR_GAINS_FILE, GAINS_DIR } from './buildIndex.constants';
import { implausibleGains } from './utils/stack/gains/implausibleGains';
import { parseObservations } from './utils/stack/gains/parseObservations';
import { solveGains } from './utils/stack/gains/solveGains';
import { weightedMedian } from './utils/stack/gains/weightedMedian';

const names = readdirSync(GAINS_DIR).filter((name) => name.endsWith('.jsonl'));
const files = names.map((name) => ({
    name,
    ...parseObservations(readFileSync(new URL(name, GAINS_DIR), 'utf8')),
}));
if (files.length === 0) {
    console.error(`no observation files in ${GAINS_DIR.pathname}; run measure-gains first`);
    process.exit(1);
}
const odd = files.find(({ constants }) => constants !== files[0].constants);
if (odd) {
    console.error(`${odd.name} and ${files[0].name} were measured with different constants`);
    process.exit(1);
}

// Last file wins per pair, so a leftover shard file (a rerun with other shard counts) cannot double-count.
const byName = new Map(files.flatMap(({ pairs }) => pairs).map((p) => [p.pair, p.observations]));
const observations = [...byName.values()].flat();
const { gains, groups } = solveGains(observations);
const implausible = implausibleGains(gains);
if (implausible.length > 0) {
    console.error(`implausible gains; ${DETECTOR_GAINS_FILE.pathname} not written:`);
    for (const key of implausible) console.error(`  ${key}  ${gains[key].toFixed(4)}`);
    process.exit(1);
}
// solveGains returns its keys sorted, so the JSON, and with it the id, does not depend on file order.
const id = createHash('sha256').update(JSON.stringify(gains)).digest('hex').slice(0, 12);
writeFileSync(DETECTOR_GAINS_FILE, `${JSON.stringify({ id, gains }, null, 4)}\n`);

console.log(
    `${observations.length} edges, ${Object.keys(gains).length} keys, ${groups} group(s), id ${id}`,
);
for (const [key, gain] of Object.entries(gains)) console.log(`  ${key}  ${gain.toFixed(4)}`);
const byPair = new Map<string, GainObservation[]>();
for (const o of observations) {
    // One line per detector pair: read it as a/b with a < b, negating d when it was measured the other way.
    const flip = o.a > o.b;
    const edge = flip ? { a: o.b, b: o.a, d: -o.d, w: o.w } : o;
    const name = `${edge.a} / ${edge.b}`;
    if (!byPair.has(name)) byPair.set(name, []);
    byPair.get(name)!.push(edge);
}
for (const [pair, edges] of byPair) {
    const d = weightedMedian(
        edges.map((e) => e.d),
        edges.map((e) => e.w),
    );
    const { a, b } = edges[0];
    const corrected = d - Math.log(gains[a]) + Math.log(gains[b]);
    console.log(
        `  ${pair}: raw ${Math.exp(d).toFixed(4)}, corrected ${Math.exp(corrected).toFixed(4)} (${edges.length} edges)`,
    );
}
