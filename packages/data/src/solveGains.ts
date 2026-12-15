/**
 * Solves every `build/gains/*.jsonl` (`measure-gains`) into `detectorGains.json`, whose `id` is the first
 * 12 hex of the sha256 of its gains JSON, keys sorted. Each key pair's observations are pooled over its
 * cells into one slope (`poolKeyPair`), printed with its fit and verdict; the accepted pairs are the
 * solve's edges. Prints each key's gain, and per accepted pair its raw slope and the one left after
 * correction (it should be 1). A gain past GAIN_MAX_LOG_RATIO in |ln| (`implausibleGains`) is printed
 * and the file is not written.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { GainObservation } from './@types/gains/GainObservation';
import type { PooledPair } from './@types/gains/PooledPair';
import { DETECTOR_GAINS_FILE, GAINS_DIR } from './buildIndex.constants';
import { implausibleGains } from './utils/stack/gains/implausibleGains';
import { parseObservations } from './utils/stack/gains/parseObservations';
import { poolKeyPair } from './utils/stack/gains/poolKeyPair';
import { solveGains } from './utils/stack/gains/solveGains';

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
// measure-gains writes every observation a < b, so one name is one key pair.
const byKeyPair = new Map<string, GainObservation[]>();
for (const o of observations) {
    const name = `${o.a} / ${o.b}`;
    if (!byKeyPair.has(name)) byKeyPair.set(name, []);
    byKeyPair.get(name)!.push(o);
}
const accepted: PooledPair[] = [];
const rejections = new Map<string, number>();
for (const [name, group] of byKeyPair) {
    const pair = poolKeyPair(group);
    const s = Math.exp(pair.d);
    const verdict = 'reason' in pair ? pair.reason : 'accepted';
    console.log(
        `  ${name}: ${pair.cells} cells, s ${s.toFixed(4)} ± ${(s / Math.sqrt(pair.w)).toFixed(4)}, χ²_red ${pair.chi2.toFixed(2)}, ${verdict}`,
    );
    if ('reason' in pair) rejections.set(pair.reason, (rejections.get(pair.reason) ?? 0) + 1);
    else accepted.push(pair);
}
const byReason = [...rejections].map(([reason, n]) => `${n} ${reason}`).join(', ');
console.log(
    `${accepted.length} of ${byKeyPair.size} key pairs solved (${observations.length} observations), rejected: ${byReason || 'none'}`,
);

const { gains, groups } = solveGains(accepted);
console.log(`${Object.keys(gains).length} keys, ${groups} group(s)`);
for (const [key, gain] of Object.entries(gains)) console.log(`  ${key}  ${gain.toFixed(4)}`);
for (const { a, b, d } of accepted) {
    const corrected = d - Math.log(gains[a]) + Math.log(gains[b]);
    console.log(
        `  ${a} / ${b}: raw ${Math.exp(d).toFixed(4)}, corrected ${Math.exp(corrected).toFixed(4)}`,
    );
}
// Printed before the guard, so a refused solve still shows every gain to tune against.
const implausible = implausibleGains(gains);
if (implausible.length > 0) {
    console.error(`implausible gains; ${DETECTOR_GAINS_FILE.pathname} not written:`);
    for (const key of implausible) console.error(`  ${key}  ${gains[key].toFixed(4)}`);
    process.exit(1);
}
// solveGains returns its keys sorted, so the JSON, and with it the id, does not depend on file order.
const id = createHash('sha256').update(JSON.stringify(gains)).digest('hex').slice(0, 12);
writeFileSync(DETECTOR_GAINS_FILE, `${JSON.stringify({ id, gains }, null, 4)}\n`);
console.log(`id ${id}`);
