/** Solve the dense system m x = rhs in place by Gaussian elimination with partial pivoting. */
export function solveDense(m: number[][], rhs: number[]): number[] {
    const n = rhs.length;
    for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
        [m[c], m[p]] = [m[p], m[c]];
        [rhs[c], rhs[p]] = [rhs[p], rhs[c]];
        for (let r = c + 1; r < n; r++) {
            const f = m[r][c] / m[c][c];
            for (let k = c; k < n; k++) m[r][k] -= f * m[c][k];
            rhs[r] -= f * rhs[c];
        }
    }
    const x = new Array<number>(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
        let s = rhs[r];
        for (let k = r + 1; k < n; k++) s -= m[r][k] * x[k];
        x[r] = s / m[r][r];
    }
    return x;
}
