import { describe, expect, it } from 'vitest';
import { CURVE_KNOTS } from '../../src/recipes/steps/toneStep.constants';
import { monotoneTangents } from '../../src/utils/display/monotoneTangents';

const H = 1 / (CURVE_KNOTS - 1);

// A seeded LCG: the property runs over the same "random" cases every time.
function lcg(seed: number): () => number {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) % 2 ** 32;
        return s / 2 ** 32;
    };
}

describe('monotoneTangents', () => {
    it('identity knots give unit tangents', () => {
        const tangents = monotoneTangents([0, 0.25, 0.5, 0.75, 1], H);
        tangents.forEach((m) => expect(m).toBeCloseTo(1, 12));
    });

    it('tangents keep any rising curve monotone', () => {
        const random = lcg(11);
        for (let run = 0; run < 500; run++) {
            // Sorted uniforms, with ties forced in often enough to exercise flat segments.
            const ys = Array.from({ length: CURVE_KNOTS }, () => random())
                .map((y) => (random() < 0.3 ? Math.round(y * 2) / 2 : y))
                .sort((a, b) => a - b);
            const m = monotoneTangents(ys, H);
            m.forEach((t) => expect(t).toBeGreaterThanOrEqual(0));
            for (let k = 0; k < CURVE_KNOTS - 1; k++) {
                const d = (ys[k + 1] - ys[k]) / H;
                if (d === 0) {
                    expect([m[k], m[k + 1]]).toEqual([0, 0]);
                } else {
                    // Fritsch–Carlson: inside this circle the Hermite segment cannot overshoot.
                    expect((m[k] / d) ** 2 + (m[k + 1] / d) ** 2).toBeLessThanOrEqual(9 + 1e-9);
                }
            }
        }
    });
});
