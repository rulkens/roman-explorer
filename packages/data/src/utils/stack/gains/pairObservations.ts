import type { PairEdges } from '../../../@types/gains/PairEdges';
import type { SkySamples } from '../../../@types/stack/SkySamples';
import { pairedSamples } from '../pairedSamples';
import { NODE_KEY_BASE } from '../stack.constants';
import { GAIN_MIN_SHARED } from './gains.constants';
import { gainKeyOf } from './gainKeyOf';
import { pairRatio } from './pairRatio';

/**
 * The edges two visits' raw samples give: one per combination pair where each side is a single input
 * (a pure difference of two nodes), their gain keys differ and they share ≥ GAIN_MIN_SHARED values.
 * `membersA`/`membersB` are the visits' input file names (`AsdfTree.inputs`). A pair `pairRatio`
 * refuses goes to `rejected` with its reason.
 */
export function pairObservations(
    a: SkySamples,
    membersA: readonly string[],
    b: SkySamples,
    membersB: readonly string[],
): PairEdges {
    const { edges, rejected }: PairEdges = { edges: [], rejected: [] };
    for (const [key, values] of pairedSamples(a, b)) {
        const [inputsA, inputsB] = [
            a.inputs[Math.floor(key / NODE_KEY_BASE)],
            b.inputs[key % NODE_KEY_BASE],
        ];
        if (inputsA.length !== 1 || inputsB.length !== 1 || values.a.length < GAIN_MIN_SHARED)
            continue;
        const [keyA, keyB] = [gainKeyOf(membersA[inputsA[0]]), gainKeyOf(membersB[inputsB[0]])];
        if (keyA === keyB) continue;
        const ratio = pairRatio(values.a, values.b);
        if ('reason' in ratio) rejected.push({ a: keyA, b: keyB, reason: ratio.reason });
        else edges.push({ a: keyA, b: keyB, ...ratio });
    }
    return { edges, rejected };
}
