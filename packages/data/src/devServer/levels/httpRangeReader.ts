import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { ByteRange } from '../../@types/devServer/ByteRange';
import { splitByteRange } from '../../utils/levels/splitByteRange';
import { createPartLimiter } from './createPartLimiter';
import {
    MAX_CONCURRENT_PARTS,
    RANGE_PART_MIN_BYTES,
    RANGE_PARTS,
    RANGE_READ_TIMEOUT_MS,
} from './levels.constants';

/** Fails unless the server honoured the range: a 200 would be the whole multi-hundred-MB file. */
async function fetchRange(url: string, start: number, endInclusive: number): Promise<Response> {
    const response = await fetch(url, {
        headers: { Range: `bytes=${start}-${endInclusive}` },
        signal: AbortSignal.timeout(RANGE_READ_TIMEOUT_MS),
    });
    if (response.status !== 206)
        throw new Error(`${url} bytes=${start}-${endInclusive}: HTTP ${response.status}`);
    return response;
}

/** Streams one part straight into its slot of `out`, so no part-sized buffer outlives the read. */
async function readPart(url: string, part: ByteRange, out: Uint8Array, offset: number) {
    const response = await fetchRange(url, part.start, part.endInclusive);
    const expected = part.endInclusive - part.start + 1;
    const reader = response.body?.getReader();
    let got = 0;
    for (let chunk = await reader?.read(); chunk && !chunk.done; chunk = await reader?.read()) {
        if (got + chunk.value.length > expected) break;
        out.set(chunk.value, offset + got);
        got += chunk.value.length;
    }
    if (got !== expected)
        throw new Error(
            `${url} bytes=${part.start}-${part.endInclusive}: got ${got} of ${expected}`,
        );
}

/** Range reads over global `fetch`; the size is the total in `Content-Range: bytes 0-0/<size>`. */
export function createHttpRangeReader(): RangeReader {
    const limited = createPartLimiter(MAX_CONCURRENT_PARTS);
    return {
        async size(url) {
            const response = await fetchRange(url, 0, 0);
            await response.arrayBuffer();
            const total = Number(response.headers.get('content-range')?.split('/')[1]);
            if (!Number.isInteger(total)) throw new Error(`${url}: no size in Content-Range`);
            return total;
        },
        async read(url, start, endInclusive) {
            const out = new Uint8Array(endInclusive - start + 1);
            const parts = splitByteRange(start, endInclusive, RANGE_PARTS, RANGE_PART_MIN_BYTES);
            await Promise.all(
                parts.map((part) => limited(() => readPart(url, part, out, part.start - start))),
            );
            return out;
        },
    };
}
