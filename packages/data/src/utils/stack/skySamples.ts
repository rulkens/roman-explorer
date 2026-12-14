import type { SkySamples } from '../../@types/stack/SkySamples';
import { CONTEXT_PLANE_BITS } from './stack.constants';

/**
 * Samples `data` at every `stride`-th pixel that exactly one input made and that is finite. `context` is
 * `planes` planes of the image, input `i` at bit `i % 32` of plane `Math.floor(i / 32)`.
 */
export function skySamples(
    data: Float32Array,
    context: Uint32Array,
    planes: number,
    stride: number,
): SkySamples {
    const n = data.length;
    const cap = Math.ceil(n / stride);
    const pixels = new Uint32Array(cap);
    const values = new Float32Array(cap);
    const inputs = new Uint16Array(cap);
    let kept = 0;
    for (let p = 0; p < n; p += stride) {
        if (!Number.isFinite(data[p])) continue;
        let input = -1;
        for (let plane = 0; plane < planes; plane++) {
            const bits = context[plane * n + p];
            if (bits === 0) continue;
            // A second set bit, in this plane or an earlier one, makes it a multi-input pixel.
            if (input >= 0 || (bits & (bits - 1)) !== 0) {
                input = -2;
                break;
            }
            input = plane * CONTEXT_PLANE_BITS + 31 - Math.clz32(bits);
        }
        if (input < 0) continue;
        pixels[kept] = p;
        values[kept] = data[p];
        inputs[kept] = input;
        kept++;
    }
    return {
        pixels: pixels.slice(0, kept),
        values: values.slice(0, kept),
        inputs: inputs.slice(0, kept),
    };
}
