/** `height` rows of `widthBytes` each, taken from `padded`, whose rows start `rowBytes` apart, into a packed copy. */
export function unpadRows(
    padded: Uint8Array,
    widthBytes: number,
    height: number,
    rowBytes: number,
): Uint8Array {
    const packed = new Uint8Array(widthBytes * height);
    for (let y = 0; y < height; y++)
        packed.set(padded.subarray(y * rowBytes, y * rowBytes + widthBytes), y * widthBytes);
    return packed;
}
