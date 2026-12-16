import { expect } from 'vitest';

/**
 * A PSB channel compressed with PackBits (compression 1), decoded from Adobe's spec and Apple's TN1023: a u32 byte
 * count per row, then the rows. A header byte n ≥ 0 copies n + 1 literal bytes; −127…−1 repeats the next byte 1 − n
 * times; −128 is a no-op. Returns the decoded rows.
 */
export function unpackBits(file: Uint8Array, start: number, height: number): Uint8Array[] {
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    expect(view.getUint16(start)).toBe(1);
    const counts = Array.from({ length: height }, (_, y) => view.getUint32(start + 2 + 4 * y));
    let at = start + 2 + 4 * height;
    return counts.map((count) => {
        const end = at + count;
        const row: number[] = [];
        while (at < end) {
            const n = view.getInt8(at++);
            if (n >= 0) row.push(...file.subarray(at, (at += n + 1)));
            else if (n > -128) row.push(...Array<number>(1 - n).fill(file[at++]));
        }
        expect(at).toBe(end);
        return Uint8Array.from(row);
    });
}
