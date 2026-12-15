import type { GainObservation } from '../../../@types/gains/GainObservation';
import type { SkySamples } from '../../../@types/stack/SkySamples';
import { pairedSamples } from '../pairedSamples';
import { NODE_KEY_BASE } from '../stack.constants';
import { GAIN_MIN_SHARED } from './gains.constants';
import { gainKeyOf } from './gainKeyOf';
import { pairBins } from './pairBins';

/**
 * The observations two visits' raw samples give: one per combination pair where each side is a single
 * input (a pure difference of two nodes), their gain keys differ, they share ≥ GAIN_MIN_SHARED values
 * and at least one bin survives. `membersA`/`membersB` are the visits' input file names
 * (`AsdfTree.inputs`). Written a < b, so a key pair reads one way in every cell.
 */
export function pairObservations(
    a: SkySamples,
    membersA: readonly string[],
    b: SkySamples,
    membersB: readonly string[],
): GainObservation[] {
    const observations: GainObservation[] = [];
    for (const [key, values] of pairedSamples(a, b)) {
        const [inputsA, inputsB] = [
            a.inputs[Math.floor(key / NODE_KEY_BASE)],
            b.inputs[key % NODE_KEY_BASE],
        ];
        if (inputsA.length !== 1 || inputsB.length !== 1 || values.a.length < GAIN_MIN_SHARED)
            continue;
        const [keyA, keyB] = [gainKeyOf(membersA[inputsA[0]]), gainKeyOf(membersB[inputsB[0]])];
        if (keyA === keyB) continue;
        const flip = keyA > keyB;
        const bins = flip ? pairBins(values.b, values.a) : pairBins(values.a, values.b);
        if (bins.length > 0)
            observations.push(flip ? { a: keyB, b: keyA, bins } : { a: keyA, b: keyB, bins });
    }
    return observations;
}
