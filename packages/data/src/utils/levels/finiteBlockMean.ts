/** Mean of the finite values in the `size`×`size` block at (`row0`,`col0`); NaN when none are. */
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
            // NaN and ±Infinity both give NaN here: the shader and pairOffset read either as no data.
            if (v - v === 0) {
                sum += v;
                count++;
            }
        }
    }
    return count ? sum / count : NaN;
}
