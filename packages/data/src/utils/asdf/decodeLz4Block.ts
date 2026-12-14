import type { LengthRead } from '../../@types/asdf/LengthRead';
import { LZ4_EXTENSION_MAX, LZ4_MIN_MATCH, LZ4_NIBBLE_MAX } from './asdf.constants';

/** Reads a nibble's extension bytes; returns the full length and the advanced source position (`next`). */
function extend(src: Uint8Array, s: number, base: number): LengthRead {
    let length = base;
    if (base === LZ4_NIBBLE_MAX) {
        let b: number;
        do {
            b = src[s++];
            length += b;
        } while (b === LZ4_EXTENSION_MAX);
    }
    return { length, next: s };
}

/**
 * Decodes one raw lz4 block into `dst` from `dstPos`; returns the new `dstPos`.
 * Stops when the input ends after the literals or after a match (strict lz4 ends on literals;
 * the Roman coadd chunks are decoded the same way, so both are accepted).
 */
export function decodeLz4Block(src: Uint8Array, dst: Uint8Array, dstPos: number): number {
    let s = 0;
    while (s < src.length) {
        const token = src[s++];
        const lit = extend(src, s, token >> 4);
        const literals = lit.length;
        s = lit.next;
        dst.set(src.subarray(s, s + literals), dstPos);
        s += literals;
        dstPos += literals;
        if (s >= src.length) break;
        const offset = src[s] | (src[s + 1] << 8);
        s += 2;
        const ext = extend(src, s, token & LZ4_NIBBLE_MAX);
        const match = ext.length + LZ4_MIN_MATCH;
        s = ext.next;
        // A match may overlap its own output (offset < length): copied in runs that double, each read
        // lies wholly before its write. A coadd's NaN margin is ~90 MB of such matches.
        const from = dstPos - offset;
        const end = dstPos + match;
        while (dstPos < end) {
            const run = Math.min(dstPos - from, end - dstPos);
            dst.copyWithin(dstPos, from, from + run);
            dstPos += run;
        }
    }
    return dstPos;
}
