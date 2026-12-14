import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import {
    PLANE_CLIP_HIGH,
    PLANE_CLIP_LOW,
    PLANE_COLLINEAR,
    PLANE_MIN_SAMPLES,
    PLANE_ROUNDS,
} from './seams.constants';

const median = (values: number[]) => {
    const sorted = [...values].sort((x, y) => x - y);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Least squares v = c0 + a·ξ + b·η about the rows' mean (well conditioned); null under three rows or on one line. */
function leastSquares(rows: Vec3[]): Vec3 | null {
    const n = rows.length;
    if (n < PLANE_MIN_SAMPLES) return null;
    const [mx, my, mv] = [0, 1, 2].map((k) => rows.reduce((s, r) => s + r[k], 0) / n);
    let [xx, xy, yy, xv, yv] = [0, 0, 0, 0, 0];
    for (const [x, y, v] of rows) {
        const [dx, dy, dv] = [x - mx, y - my, v - mv];
        xx += dx * dx;
        xy += dx * dy;
        yy += dy * dy;
        xv += dx * dv;
        yv += dy * dv;
    }
    const det = xx * yy - xy * xy;
    if (!(det > PLANE_COLLINEAR * (xx + yy) ** 2)) return null;
    const a = (yy * xv - xy * yv) / det;
    const b = (xx * yv - xy * xv) / det;
    return [mv - a * mx - b * my, a, b];
}

/**
 * A clipped plane through rows of (ξ, η, v): PLANE_ROUNDS rounds, each clipping every row by its residual against
 * the last fit, in MADs (median |residual| over the rows that fit kept), then refitting. c0 is then set so the kept
 * rows' residual median is 0: least squares centres the mean, which faint sources lift.
 */
export function fitPlane(rows: Vec3[]): Vec3 | null {
    let kept = rows;
    let plane = leastSquares(kept);
    for (let round = 0; round < PLANE_ROUNDS && plane; round++) {
        const [c, a, b] = plane;
        const residual = (r: Vec3) => r[2] - (c + a * r[0] + b * r[1]);
        const mad = median(kept.map((r) => Math.abs(residual(r))));
        kept = rows.filter((r) => {
            const off = residual(r);
            return off <= PLANE_CLIP_HIGH * mad && off >= -PLANE_CLIP_LOW * mad;
        });
        plane = leastSquares(kept);
    }
    if (!plane) return null;
    const [c, a, b] = plane;
    return [c + median(kept.map((r) => r[2] - (c + a * r[0] + b * r[1]))), a, b];
}
