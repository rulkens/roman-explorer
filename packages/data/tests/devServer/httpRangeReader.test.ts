import { afterEach, expect, test, vi } from 'vitest';
import { createHttpRangeReader } from '../../src/devServer/levels/httpRangeReader';
import {
    MAX_CONCURRENT_PARTS,
    RANGE_PART_MIN_BYTES,
    RANGE_PARTS,
    RANGE_RETRIES,
} from '../../src/devServer/levels/levels.constants';

const URL_ = 'https://example.test/file.asdf';
const byteAt = (i: number) => (i * 31 + 7) & 255;

/** `byteAt` has period 256, so tile one period: a per-byte callback over ~100 MB took seconds and timed out under load. */
function patternBytes(start: number, length: number): Uint8Array<ArrayBuffer> {
    const out = new Uint8Array(length);
    const period = Uint8Array.from({ length: 256 }, (_, i) => byteAt(start + i));
    for (let at = 0; at < length; at += 256)
        out.set(period.subarray(0, Math.min(256, length - at)), at);
    return out;
}

/** Serves `byteAt` over ranges; `tweak` can shorten or fail a part. */
function fakeFetch(
    tweak: (start: number, bytes: Uint8Array<ArrayBuffer>) => Response | Uint8Array<ArrayBuffer> = (
        _,
        b,
    ) => b,
    failures?: (init: RequestInit) => Error | undefined,
) {
    const requests: string[] = [];
    let live = 0;
    let peak = 0;
    const impl = async (_url: unknown, init: RequestInit) => {
        const range = (init.headers as Record<string, string>).Range;
        requests.push(range);
        if (failures) {
            const fail = failures(init);
            if (fail) throw fail;
        }
        const [start, end] = range.slice('bytes='.length).split('-').map(Number);
        const bytes = patternBytes(start, end - start + 1);
        live++;
        peak = Math.max(peak, live);
        // microtask yields, not timers: concurrency still overlaps and no wall-clock is involved
        for (let i = 0; i < 5; i++) await Promise.resolve();
        live--;
        const made = tweak(start, bytes);
        return made instanceof Response ? made : new Response(made, { status: 206 });
    };
    vi.stubGlobal('fetch', impl);
    return { requests, peak: () => peak };
}

afterEach(() => vi.unstubAllGlobals());

test('a big range is fetched as ordered parts that assemble with no gap or overlap', async () => {
    const { requests } = fakeFetch();
    const length = RANGE_PART_MIN_BYTES * 5 + 123;
    const start = 1000;
    const out = await createHttpRangeReader(0).read(URL_, start, start + length - 1);
    expect(requests).toHaveLength(5);
    expect(out.length).toBe(length);
    for (let i = 0; i < length; i += 4099) expect(out[i]).toBe(byteAt(start + i));
    expect(out[length - 1]).toBe(byteAt(start + length - 1));
});

test('parts and open sockets stay within their caps', async () => {
    const { requests, peak } = fakeFetch();
    const bytes = RANGE_PART_MIN_BYTES * (RANGE_PARTS + 8);
    await createHttpRangeReader(0).read(URL_, 0, bytes - 1);
    expect(requests).toHaveLength(RANGE_PARTS);
    expect(peak()).toBeLessThanOrEqual(MAX_CONCURRENT_PARTS);
});

test('a range under twice the part minimum is one request', async () => {
    const { requests } = fakeFetch();
    await createHttpRangeReader(0).read(URL_, 0, RANGE_PART_MIN_BYTES * 2 - 2);
    expect(requests).toHaveLength(1);
});

test('a short part fails the read', async () => {
    fakeFetch((start, bytes) => (start > 0 ? bytes.subarray(0, bytes.length - 1) : bytes));
    await expect(
        createHttpRangeReader(0).read(URL_, 0, RANGE_PART_MIN_BYTES * 3 - 1),
    ).rejects.toThrow(/got \d+ of \d+/);
});

test('a failed part fails the read', async () => {
    fakeFetch((start, bytes) => (start > 0 ? new Response('no', { status: 200 }) : bytes));
    await expect(
        createHttpRangeReader(0).read(URL_, 0, RANGE_PART_MIN_BYTES * 3 - 1),
    ).rejects.toThrow(/HTTP 200/);
});

const THREE_PARTS = RANGE_PART_MIN_BYTES * 3 - 1;
const isSecondPart = (init: RequestInit) =>
    (init.headers as Record<string, string>).Range.startsWith(`bytes=${RANGE_PART_MIN_BYTES}-`);

test('a part that fails once with a network error is retried and the bytes are exact', async () => {
    let failed = false;
    const { requests } = fakeFetch(undefined, (init) => {
        if (failed || !isSecondPart(init)) return undefined;
        failed = true;
        return new TypeError('fetch failed');
    });
    const out = await createHttpRangeReader(0).read(URL_, 0, THREE_PARTS);
    expect(requests).toHaveLength(4);
    for (let i = 0; i <= THREE_PARTS; i += 4099) expect(out[i]).toBe(byteAt(i));
    expect(out[THREE_PARTS]).toBe(byteAt(THREE_PARTS));
});

test('a part that keeps failing fails the read after the retries', async () => {
    const { requests } = fakeFetch(undefined, (init) =>
        isSecondPart(init) ? new TypeError('fetch failed') : undefined,
    );
    await expect(createHttpRangeReader(0).read(URL_, 0, THREE_PARTS)).rejects.toThrow(
        /fetch failed/,
    );
    expect(requests.filter((r) => r.startsWith(`bytes=${RANGE_PART_MIN_BYTES}-`))).toHaveLength(
        RANGE_RETRIES + 1,
    );
});

test('a 5xx is retried', async () => {
    let served = 0;
    fakeFetch((start, bytes) =>
        start > 0 && served++ === 0 ? new Response('no', { status: 503 }) : bytes,
    );
    const out = await createHttpRangeReader(0).read(URL_, 0, THREE_PARTS);
    expect(out[THREE_PARTS]).toBe(byteAt(THREE_PARTS));
});

test('a 404 is not retried', async () => {
    const { requests } = fakeFetch((start, bytes) =>
        start > 0 ? new Response('no', { status: 404 }) : bytes,
    );
    await expect(createHttpRangeReader(0).read(URL_, 0, THREE_PARTS)).rejects.toThrow(/HTTP 404/);
    expect(requests).toHaveLength(3);
});

test('onRead ends at the range length', async () => {
    fakeFetch();
    const reads: number[] = [];
    await createHttpRangeReader(0).read(URL_, 0, THREE_PARTS, (read) => reads.push(read));
    expect(reads.at(-1)).toBe(THREE_PARTS + 1);
});

/** Half the part's bytes, then a network error mid-body (queued chunks would be lost to an immediate error). */
function breaksMidway(bytes: Uint8Array<ArrayBuffer>): Response {
    let sent = false;
    const body = new ReadableStream<Uint8Array>({
        pull(controller) {
            if (sent) return controller.error(new TypeError('terminated'));
            sent = true;
            controller.enqueue(bytes.subarray(0, bytes.length / 2));
        },
    });
    return new Response(body, { status: 206 });
}

test('onRead falls back when a part is retried, then reaches the length', async () => {
    let broken = false;
    fakeFetch((start, bytes) => {
        if (broken || start !== RANGE_PART_MIN_BYTES) return bytes;
        broken = true;
        return breaksMidway(bytes);
    });
    const reads: number[] = [];
    await createHttpRangeReader(0).read(URL_, 0, THREE_PARTS, (read) => reads.push(read));
    expect(reads.some((read, i) => read < reads[i - 1])).toBe(true);
    expect(reads.at(-1)).toBe(THREE_PARTS + 1);
});
