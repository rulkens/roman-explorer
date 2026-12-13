/**
 * Fritsch–Carlson tangents for a monotone cubic Hermite through knots `ys` spaced `h` apart: each a three-point
 * mean of the neighbouring secants, 0 at a local extremum or beside a flat segment, then shrunk per segment
 * until (m_k / d)² + (m_{k+1} / d)² ≤ 9, inside which the segment cannot overshoot (Fritsch & Carlson 1980).
 */
export function monotoneTangents(ys: number[], h: number): number[] {
    const d = ys.slice(1).map((y, k) => (y - ys[k]) / h);
    const m = ys.map((_, k) => {
        if (k === 0) return d[0];
        if (k === d.length) return d[k - 1];
        return d[k - 1] * d[k] > 0 ? (d[k - 1] + d[k]) / 2 : 0;
    });
    d.forEach((dk, k) => {
        if (dk === 0) return; // both its tangents are 0 already
        const r = Math.hypot(m[k] / dk, m[k + 1] / dk);
        if (r <= 3) return;
        m[k] *= 3 / r;
        m[k + 1] *= 3 / r;
    });
    return m;
}
