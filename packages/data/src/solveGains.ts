/**
 * Solves every `build/gains/*.jsonl` (`measure-gains`) into `detectorGains.json`, whose `id` is the first
 * 12 hex of the sha256 of its gains with sorted keys. Prints each key's gain, and per key pair the
 * weighted-median ratio raw and after correction (the correction should leave 1).
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { GainObservation } from './@types/gains/GainObservation';
import { DETECTOR_GAINS_FILE, GAINS_DIR } from './buildIndex.constants';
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

const observations = files.flatMap(({ pairs }) => pairs.flatMap((p) => p.observations));
const { gains, groups } = solveGains(observations);
const sorted = Object.fromEntries(Object.entries(gains).sort(([a], [b]) => a.localeCompare(b)));
const id = createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 12);
writeFileSync(DETECTOR_GAINS_FILE, `${JSON.stringify({ id, gains: sorted }, null, 4)}\n`);

console.log(
    `${observations.length} edges, ${Object.keys(sorted).length} keys, ${groups} group(s), id ${id}`,
);
for (const [key, gain] of Object.entries(sorted)) console.log(`  ${key}  ${gain.toFixed(4)}`);
const byPair = new Map<string, GainObservation[]>();
for (const o of observations)
    byPair.set(`${o.a} / ${o.b}`, [...(byPair.get(`${o.a} / ${o.b}`) ?? []), o]);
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
