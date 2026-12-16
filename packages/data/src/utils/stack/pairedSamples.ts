import type { PairedValues } from '../../@types/stack/PairedValues';
import type { SkySamples } from '../../@types/stack/SkySamples';
import { NODE_KEY_BASE } from './stack.constants';

/** By `comboA * NODE_KEY_BASE + comboB`: the paired values of each combination pair `a` and `b` share. */
export function pairedSamples(a: SkySamples, b: SkySamples): Map<number, PairedValues> {
    const pairs = new Map<number, PairedValues>();
    for (let i = 0, j = 0; i < a.pixels.length && j < b.pixels.length;) {
        if (a.pixels[i] < b.pixels[j]) i++;
        else if (a.pixels[i] > b.pixels[j]) j++;
        else {
            const key = a.combos[i] * NODE_KEY_BASE + b.combos[j];
            let pair = pairs.get(key);
            if (!pair) pairs.set(key, (pair = { a: [], b: [] }));
            pair.a.push(a.values[i++]);
            pair.b.push(b.values[j++]);
        }
    }
    return pairs;
}
