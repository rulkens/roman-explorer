/**
 * One σ per level for a whole filter: the median of its pooled cells, NaN where no cell has one. One number per
 * filter and level means softness and fade are equal on both sides of every boundary.
 */
export function sigmaMedians(pooled: number[][]): number[] {
    return pooled.map((cells) => {
        if (cells.length === 0) return NaN;
        const sorted = [...cells].sort((a, b) => a - b);
        const mid = sorted.length >> 1;
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    });
}
