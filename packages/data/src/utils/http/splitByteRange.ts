import type { ByteRange } from '../../@types/devServer/ByteRange';

/**
 * Cuts a range into at most `maxParts` contiguous parts of at least `minPartBytes` each (the
 * remainder spread over the first parts), so a range under twice the minimum stays one part.
 */
export function splitByteRange(
    start: number,
    endInclusive: number,
    maxParts: number,
    minPartBytes: number,
): ByteRange[] {
    const length = endInclusive - start + 1;
    const count = Math.max(1, Math.min(maxParts, Math.floor(length / minPartBytes)));
    const base = Math.floor(length / count);
    const extra = length % count;
    const parts: ByteRange[] = [];
    let next = start;
    for (let i = 0; i < count; i++) {
        const size = base + (i < extra ? 1 : 0);
        parts.push({ start: next, endInclusive: next + size - 1 });
        next += size;
    }
    return parts;
}
