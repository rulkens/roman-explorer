import { CONTEXT_PLANE_BITS } from './context.constants';

/** The inputs that made pixel `p`, ascending: bit `i % 32` of plane `Math.floor(i / 32)` is input `i`. */
export function contextInputs(
    context: Uint32Array,
    planes: number,
    n: number,
    p: number,
): number[] {
    const inputs: number[] = [];
    for (let plane = 0; plane < planes; plane++)
        for (let bits = context[plane * n + p]; bits !== 0; bits &= bits - 1)
            inputs.push(plane * CONTEXT_PLANE_BITS + 31 - Math.clz32(bits & -bits));
    return inputs;
}
