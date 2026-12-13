import { afterEach, expect, test, vi } from 'vitest';
import { createHttpRangeReader } from '../../src/devServer/levels/httpRangeReader';
import {
    MAX_CONCURRENT_PARTS,
    RANGE_PART_MIN_BYTES,
    RANGE_PARTS,
} from '../../src/devServer/levels/levels.constants';

const URL_ = 'https://example.test/file.asdf';
const byteAt = (i: number) => (i * 31 + 7) & 255;

/** Serves `byteAt` over ranges; `tweak` can shorten or fail a part. */
function fakeFetch(
    tweak: (start: number, bytes: Uint8Array<ArrayBuffer>) => Response | Uint8Array<ArrayBuffer> = (
        _,
        b,
    ) => b,
) {
    const requests: string[] = [];
    let live = 0;
    let peak = 0;
    const impl = async (_url: unknown, init: RequestInit) => {
        const range = (init.headers as Record<string, string>).Range;
        requests.push(range);
        const [start, end] = range.slice('bytes='.length).split('-').map(Number);
        const bytes = Uint8Array.from({ length: end - start + 1 }, (_, i) => byteAt(start + i));
        live++;
        peak = Math.max(peak, live);
        await new Promise((r) => setTimeout(r, 1));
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
    const out = await createHttpRangeReader().read(URL_, start, start + length - 1);
    expect(requests).toHaveLength(5);
    expect(out.length).toBe(length);
    for (let i = 0; i < length; i += 4099) expect(out[i]).toBe(byteAt(start + i));
    expect(out[length - 1]).toBe(byteAt(start + length - 1));
});

test('parts and open sockets stay within their caps', async () => {
    const { requests, peak } = fakeFetch();
    const bytes = RANGE_PART_MIN_BYTES * (RANGE_PARTS + 8);
    await createHttpRangeReader().read(URL_, 0, bytes - 1);
    expect(requests).toHaveLength(RANGE_PARTS);
    expect(peak()).toBeLessThanOrEqual(MAX_CONCURRENT_PARTS);
});

test('a range under twice the part minimum is one request', async () => {
    const { requests } = fakeFetch();
    await createHttpRangeReader().read(URL_, 0, RANGE_PART_MIN_BYTES * 2 - 2);
    expect(requests).toHaveLength(1);
});

test('a short part fails the read', async () => {
    fakeFetch((start, bytes) => (start > 0 ? bytes.subarray(0, bytes.length - 1) : bytes));
    await expect(
        createHttpRangeReader().read(URL_, 0, RANGE_PART_MIN_BYTES * 3 - 1),
    ).rejects.toThrow(/got \d+ of \d+/);
});

test('a failed part fails the read', async () => {
    fakeFetch((start, bytes) => (start > 0 ? new Response('no', { status: 200 }) : bytes));
    await expect(
        createHttpRangeReader().read(URL_, 0, RANGE_PART_MIN_BYTES * 3 - 1),
    ).rejects.toThrow(/HTTP 200/);
});
