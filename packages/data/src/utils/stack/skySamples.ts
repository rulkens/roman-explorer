import type { SkySamples } from '../../@types/stack/SkySamples';
import { contextInputs } from '../context/contextInputs';
import { contextKey } from '../context/contextKey';

/**
 * Samples `data` at every `stride`-th pixel that is finite and that some input made, with the input
 * combination that made it. `context` is `planes` planes of the image.
 */
export function skySamples(
    data: Float32Array,
    context: Uint32Array,
    planes: number,
    stride: number,
): SkySamples {
    const n = data.length;
    const cap = Math.ceil(n / stride);
    const [pixels, values, combos] = [
        new Uint32Array(cap),
        new Float32Array(cap),
        new Uint16Array(cap),
    ];
    const keys: string[] = [];
    const inputs: number[][] = [];
    const idOf = new Map<string, number>();
    let kept = 0;
    for (let p = 0; p < n; p += stride) {
        if (!Number.isFinite(data[p])) continue;
        const key = contextKey(context, planes, n, p);
        let id = idOf.get(key);
        if (id === undefined) {
            const made = contextInputs(context, planes, n, p);
            if (made.length === 0) continue;
            id = keys.length;
            idOf.set(key, id);
            keys.push(key);
            inputs.push(made);
        }
        [pixels[kept], values[kept], combos[kept]] = [p, data[p], id];
        kept++;
    }
    return {
        pixels: pixels.slice(0, kept),
        values: values.slice(0, kept),
        combos: combos.slice(0, kept),
        keys,
        inputs,
    };
}
