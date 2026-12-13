import type { ChannelStep } from '../../@types/ChannelStep';
import { CLIP_SIGMA, MAD_SIGMA } from '../../seamCheck.constants';
import { median } from './median';

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * One channel's step across a line, with the scene's own gradient across it taken out. `d[i]` is pixel i's
 * signed depth (device px, > 0 on side A), `values[i]` its value. Per depth row, pixels more than CLIP_SIGMA
 * MAD-sigmas from the row's median (stars) are dropped; the row's level is the mean of the rest, and sigma the
 * rms of every kept pixel about its row's level. Means and rms, not medians and MAD: on 8-bit values a median
 * moves in whole steps and a MAD of 1 stands for any noise sigma from about 0.7 to 2.2 units.
 * Fit to the levels (least squares, rows equal): level = c_side + beta * d, one slope for both sides. A gradient
 * across the line is the slope and leaves c_A - c_B at 0; a seam moves one side only and is all of c_A - c_B.
 */
export function rampStep(d: number[], values: number[]): ChannelStep {
    const byDepth = new Map<number, number[]>();
    for (const [i, depth] of d.entries()) {
        const row = byDepth.get(depth);
        if (row) row.push(values[i]);
        else byDepth.set(depth, [values[i]]);
    }
    const rows = [...byDepth].map(([depth, vs]) => ({ depth, vs, m: median(vs) }));
    const clip =
        CLIP_SIGMA *
        MAD_SIGMA *
        median(rows.flatMap(({ vs, m }) => vs.map((v) => Math.abs(v - m))));
    const kept = rows.map(({ depth, vs, m }) => {
        // A clip of 0 (flat or saturated sky) keeps nothing of a row whose median falls between two values.
        const near = clip > 0 ? vs.filter((v) => Math.abs(v - m) <= clip) : vs;
        return { depth, near, level: mean(near) };
    });
    const sigma = Math.sqrt(
        mean(kept.flatMap(({ near, level }) => near.map((v) => (v - level) ** 2))),
    );
    const sides = [kept.filter((r) => r.depth > 0), kept.filter((r) => r.depth < 0)].map(
        (side) => ({
            side,
            depth: mean(side.map((r) => r.depth)),
            level: mean(side.map((r) => r.level)),
        }),
    );
    let [num, den] = [0, 0];
    for (const { side, depth, level } of sides)
        for (const r of side) {
            num += (r.depth - depth) * (r.level - level);
            den += (r.depth - depth) ** 2;
        }
    const beta = den > 0 ? num / den : 0;
    const [a, b] = sides.map(({ depth, level }) => level - beta * depth);
    const step = Math.abs(a - b);
    return { step, sigma, ratio: step === 0 ? 0 : step / sigma };
}
