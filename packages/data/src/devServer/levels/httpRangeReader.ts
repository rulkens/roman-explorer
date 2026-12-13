import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { ByteRange } from '../../@types/devServer/ByteRange';
import { splitByteRange } from '../../utils/http/splitByteRange';
import { createLimiter } from './createLimiter';
import {
    MAX_CONCURRENT_PARTS,
    RANGE_PART_MIN_BYTES,
    RANGE_PARTS,
    RANGE_FAULT_NAME,
    RANGE_READ_TIMEOUT_MS,
    RANGE_RETRIES,
    RANGE_RETRY_DELAY_MS,
} from './levels.constants';

/** A server or protocol fault that a retry cannot fix; anything else thrown is a transient network error. */
function fault(message: string): Error {
    const error = new Error(message);
    error.name = RANGE_FAULT_NAME;
    return error;
}

/**
 * Fails unless the server honoured the range: a 200 would be the whole multi-hundred-MB file.
 * A 5xx is transient (retried by the caller); any other non-206 is a fault.
 */
async function fetchRange(url: string, start: number, endInclusive: number): Promise<Response> {
    const response = await fetch(url, {
        headers: { Range: `bytes=${start}-${endInclusive}` },
        signal: AbortSignal.timeout(RANGE_READ_TIMEOUT_MS),
    });
    if (response.status !== 206) {
        const message = `${url} bytes=${start}-${endInclusive}: HTTP ${response.status}`;
        throw response.status >= 500 ? new Error(message) : fault(message);
    }
    return response;
}

/**
 * Streams one part straight into its slot of `out`, so no part-sized buffer outlives the read.
 * `onGot` hears the part's own byte count, from 0 at the attempt's start.
 */
async function readPartOnce(
    url: string,
    part: ByteRange,
    out: Uint8Array,
    offset: number,
    onGot: (got: number) => void,
) {
    onGot(0);
    const response = await fetchRange(url, part.start, part.endInclusive);
    const expected = part.endInclusive - part.start + 1;
    const reader = response.body?.getReader();
    let got = 0;
    for (let chunk = await reader?.read(); chunk && !chunk.done; chunk = await reader?.read()) {
        if (got + chunk.value.length > expected) break;
        out.set(chunk.value, offset + got);
        got += chunk.value.length;
        onGot(got);
    }
    if (got !== expected)
        throw fault(`${url} bytes=${part.start}-${part.endInclusive}: got ${got} of ${expected}`);
}

/** Each attempt restarts at the part's own offset, so a retry overwrites only that slice; each gets a fresh timeout. */
async function readPart(
    url: string,
    part: ByteRange,
    out: Uint8Array,
    offset: number,
    retryDelayMs: number,
    onGot: (got: number) => void,
) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await readPartOnce(url, part, out, offset, onGot);
        } catch (error) {
            if (attempt >= RANGE_RETRIES || (error as Error).name === RANGE_FAULT_NAME) throw error;
            await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
        }
    }
}

/**
 * Range reads over global `fetch`; the size is the total in `Content-Range: bytes 0-0/<size>`.
 * `retryDelayMs` exists so tests need no real waiting.
 */
export function createHttpRangeReader(retryDelayMs = RANGE_RETRY_DELAY_MS): RangeReader {
    const limited = createLimiter(MAX_CONCURRENT_PARTS);
    return {
        async size(url) {
            const response = await fetchRange(url, 0, 0);
            await response.arrayBuffer();
            const total = Number(response.headers.get('content-range')?.split('/')[1]);
            if (!Number.isInteger(total)) throw new Error(`${url}: no size in Content-Range`);
            return total;
        },
        async read(url, start, endInclusive, onRead) {
            const out = new Uint8Array(endInclusive - start + 1);
            const parts = splitByteRange(start, endInclusive, RANGE_PARTS, RANGE_PART_MIN_BYTES);
            const held = parts.map(() => 0);
            let read = 0;
            const onGot = (index: number) => (got: number) => {
                read += got - held[index];
                held[index] = got;
                onRead?.(read);
            };
            await Promise.all(
                parts.map((part, index) =>
                    limited(() =>
                        readPart(url, part, out, part.start - start, retryDelayMs, onGot(index)),
                    ),
                ),
            );
            return out;
        },
    };
}
