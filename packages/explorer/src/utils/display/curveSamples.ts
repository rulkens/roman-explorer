import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { monotoneTangents } from './monotoneTangents';

/** The tone curve as `perSegment` points per segment (plus the last knot), as output/finish.wesl's Hermite renders it. */
export function curveSamples(curve: readonly number[], perSegment: number): Vec2[] {
    const segments = curve.length - 1;
    const h = 1 / segments;
    const m = monotoneTangents([...curve], h);
    const samples: Vec2[] = [];
    for (let k = 0; k < segments; k++) {
        for (let i = 0; i < perSegment; i++) {
            const t = i / perSegment;
            const t2 = t * t;
            const t3 = t2 * t;
            const y =
                (2 * t3 - 3 * t2 + 1) * curve[k] +
                (t3 - 2 * t2 + t) * h * m[k] +
                (-2 * t3 + 3 * t2) * curve[k + 1] +
                (t3 - t2) * h * m[k + 1];
            samples.push([(k + t) * h, y]);
        }
    }
    samples.push([1, curve[segments]]);
    return samples;
}
