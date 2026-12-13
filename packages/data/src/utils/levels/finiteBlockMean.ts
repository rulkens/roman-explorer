/**
 * Mean of the finite values in the `size`×`size` block at (`row0`,`col0`); NaN when none are, +Infinity
 * when any value is +Infinity (saturated, see `saturatedPixels`): a saturated core stays saturated at every level.
 */
export function finiteBlockMean(
    data: Float32Array,
    stride: number,
    row0: number,
    col0: number,
    size: number,
): number {
    let sum = 0;
    let count = 0;
    for (let r = row0; r < row0 + size; r++) {
        const base = r * stride;
        for (let c = col0; c < col0 + size; c++) {
            const v = data[base + c];
            if (v === Infinity) return Infinity;
            // NaN and -Infinity give NaN here: no data.
            if (v - v === 0) {
                sum += v;
                count++;
            }
        }
    }
    return count ? sum / count : NaN;
}
