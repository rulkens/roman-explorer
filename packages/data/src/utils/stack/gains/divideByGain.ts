import type { VisitScience } from '../../../@types/stack/VisitScience';
import { comboLookup } from '../context/comboLookup';

/** In place: each made pixel divided by the mean gain of the inputs that made it; NaN and pixels of no input unchanged. Throws on a context input ≥ gains.length. */
export function divideByGain(science: VisitScience, gains: readonly number[]): void {
    const { data, context, planes } = science;
    const n = data.length;
    const gainOf = comboLookup(context, planes, n, (_key, inputs) => {
        let sum = 0;
        for (const i of inputs) {
            if (i >= gains.length) throw new Error(`gains: context input ${i} of ${gains.length}`);
            sum += gains[i];
        }
        return inputs.length ? sum / inputs.length : 1;
    });
    for (let p = 0; p < n; p++) {
        const x = data[p];
        if (x !== x) continue;
        data[p] = x / gainOf(p);
    }
}
