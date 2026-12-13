import { RADIX_BITS } from './noise.constants';

/**
 * `values` sorted ascending into a new array, as a typed `sort()` would (every NaN last), by LSD
 * radix on the float bits: 5× faster than the typed sort at the σ grid's 40 000 samples, which
 * keeps the build's σ grids inside their 300 ms budget. A float maps to an order-preserving u32
 * by flipping every bit of a negative and only the sign bit of a positive; NaN of either sign
 * maps to the top key.
 */
export function sortFloats(values: Float32Array): Float32Array {
    const n = values.length;
    const bits = new Uint32Array(values.buffer, values.byteOffset, n);
    let keys = new Uint32Array(n);
    let spare = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
        const b = bits[i];
        keys[i] = Number.isNaN(values[i])
            ? 0xffffffff
            : b >>> 31
              ? ~b >>> 0
              : (b | 0x80000000) >>> 0;
    }
    const buckets = 1 << RADIX_BITS;
    const offsets = new Uint32Array(buckets);
    for (let shift = 0; shift < 32; shift += RADIX_BITS) {
        offsets.fill(0);
        for (let i = 0; i < n; i++) offsets[(keys[i] >>> shift) & (buckets - 1)]++;
        for (let d = 0, sum = 0; d < buckets; d++) [offsets[d], sum] = [sum, sum + offsets[d]];
        for (let i = 0; i < n; i++) spare[offsets[(keys[i] >>> shift) & (buckets - 1)]++] = keys[i];
        [keys, spare] = [spare, keys];
    }
    for (let i = 0; i < n; i++) keys[i] = keys[i] >>> 31 ? keys[i] & 0x7fffffff : ~keys[i] >>> 0;
    return new Float32Array(keys.buffer);
}
