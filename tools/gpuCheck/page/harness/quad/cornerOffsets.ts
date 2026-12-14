/**
 * The sky points whose AIT projection lands exactly on the clip corners (aspect 1), as offsets from the view
 * centre (1, 0, 0) with m = identity. Hammer-Aitoff inverse in f64; the shader's AIT is Hammer / sqrt(2).
 */
export function cornerOffsets(fov: number): Float32Array<ArrayBuffer> {
    const ref = (2 * Math.sin(fov / 4)) / Math.sqrt(1 + Math.cos(fov / 4));
    const out = new Float32Array(12);
    for (let k = 0; k < 4; k++) {
        const xh = Math.SQRT2 * -(k & 1 ? 1 : -1) * ref; // clip x = -projected x
        const yh = Math.SQRT2 * (k & 2 ? -1 : 1) * ref;
        const z = Math.sqrt(1 - (xh / 4) ** 2 - (yh / 2) ** 2);
        const lam = 2 * Math.atan2(z * xh, 2 * (2 * z * z - 1));
        const phi = Math.asin(z * yh);
        out.set(
            [Math.cos(phi) * Math.cos(lam) - 1, Math.cos(phi) * Math.sin(lam), Math.sin(phi)],
            k * 3,
        );
    }
    return out;
}
