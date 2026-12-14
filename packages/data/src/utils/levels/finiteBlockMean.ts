/**
 * Mean of the finite values in the `size`×`size` block at (`row0`,`col0`). +Infinity (saturated) has weight 0,
 * so a core does not grow a coarse pixel per level; the mask carries saturation instead. With no finite value
 * the block is +Infinity if any value is, so an unfilled core stays white at every level, and NaN otherwise.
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
    let saturated = false;
    for (let r = row0; r < row0 + size; r++) {
        const base = r * stride;
        for (let c = col0; c < col0 + size; c++) {
            const v = data[base + c];
            if (v === Infinity) saturated = true;
            // NaN and -Infinity give NaN here: no data.
            else if (v - v === 0) {
                sum += v;
                count++;
            }
        }
    }
    return count ? sum / count : saturated ? Infinity : NaN;
}
