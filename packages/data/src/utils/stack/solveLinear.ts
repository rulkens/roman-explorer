/**
 * Solves the dense `a · x = b` in place by Gaussian elimination without pivoting, so `a` must be symmetric
 * positive definite (the sky match's grounded Laplacian is: its pivots never shrink to 0).
 */
export function solveLinear(a: number[][], b: number[]): number[] {
    const n = b.length;
    for (let col = 0; col < n; col++) {
        for (let row = col + 1; row < n; row++) {
            const f = a[row][col] / a[col][col];
            for (let k = col; k < n; k++) a[row][k] -= f * a[col][k];
            b[row] -= f * b[col];
        }
    }
    const x = new Array<number>(n).fill(0);
    for (let row = n - 1; row >= 0; row--) {
        let sum = b[row];
        for (let k = row + 1; k < n; k++) sum -= a[row][k] * x[k];
        x[row] = sum / a[row][row];
    }
    return x;
}
