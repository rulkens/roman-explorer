/**
 * Squared distance along one line from each sample to the nearest low point of `f` (Felzenszwalb and
 * Huttenlocher's lower envelope of parabolas), into `out`; `v` and `z` are scratch of n and n + 1.
 */
function envelope(f: Float64Array, n: number, out: Float64Array, v: Int32Array, z: Float64Array) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
        let s: number;
        while (((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]))), s <= z[k])) k--;
        v[++k] = q;
        z[k] = s;
        z[k + 1] = Infinity;
    }
    for (let q = 0, j = 0; q < n; q++) {
        while (z[j + 1] < q) j++;
        out[q] = (q - v[j]) * (q - v[j]) + f[v[j]];
    }
}

/** px²: each pixel's squared Euclidean distance to the nearest set pixel of `seed`, rows then columns. */
export function squaredDistances(seed: Uint8Array, width: number, height: number): Float32Array {
    const far = width * width + height * height;
    const longest = Math.max(width, height);
    const [f, out, z] = [
        new Float64Array(longest),
        new Float64Array(longest),
        new Float64Array(longest + 1),
    ];
    const v = new Int32Array(longest);
    const d2 = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) f[x] = seed[row + x] ? 0 : far;
        envelope(f, width, out, v, z);
        for (let x = 0; x < width; x++) d2[row + x] = out[x];
    }
    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) f[y] = d2[y * width + x];
        envelope(f, height, out, v, z);
        for (let y = 0; y < height; y++) d2[y * width + x] = out[y];
    }
    return d2;
}
