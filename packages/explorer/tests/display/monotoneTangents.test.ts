import { describe, expect, it } from 'vitest';
import { CURVE_KNOTS } from '../../src/processingRecipes/steps/finish/toneStep.constants';
import { curveSamples } from '../../src/utils/display/curveSamples';
import { monotoneTangents } from '../../src/utils/display/monotoneTangents';

const H = 1 / (CURVE_KNOTS - 1);
const SAMPLES_PER_SEGMENT = 32;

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
            // The Hermite through these tangents, sampled as the shader evaluates it, never falls.
            const y = curveSamples(ys, SAMPLES_PER_SEGMENT).map(([, v]) => v);
            y.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(y[i] - 1e-12));
        }
    });
});
