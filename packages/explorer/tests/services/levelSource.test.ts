import {
    CHUNK_HEADER_BYTES,
    F16_CHUNK_MAGIC,
} from '@roman-explorer/data/utils/codec/codec.constants';
import { allocChunk } from '@roman-explorer/data/utils/codec/allocChunk';
import { encodeF16Chunk } from '@roman-explorer/data/utils/codec/encodeF16Chunk';
import { encodeF32Chunk } from '@roman-explorer/data/utils/codec/encodeF32Chunk';
import { encodeMaskChunk } from '@roman-explorer/data/utils/codec/encodeMaskChunk';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createLevelSource } from '../../src/services/levelSource/levelSource';

const coadd = { program: 1020, fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158' };
const building = () => new Response('', { status: 202, headers: { 'Retry-After': '2' } });
const chunkPath = `/levels/1020/${coadd.fileSetName}/0/0_0`;
const chunkKey = { fileSetName: coadd.fileSetName, level: 0, cx: 0, cy: 0 };
/** The RXM1 body of a `width` × `height` mask. */
const maskBody = (width: number, height: number, mask: number[]) => {
    const image = { width, height, gutter: 0, data: new Float32Array(mask.length) };
    return encodeMaskChunk({ ...image, key: chunkKey, mask: new Uint8Array(mask) })
        .buffer as ArrayBuffer;
};
/** Answers the chunk's values path from `values` and its mask path from `mask`, in call order. */
const chunkFetcher = (values: (() => Response)[], mask: (() => Response)[]) =>
    vi.fn<typeof fetch>(async (input) =>
        (String(input).endsWith('.mask') ? mask : values).shift()!(),
    );

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('a 202 is polled every Retry-After, never backing off, so the build queue sees a fresh ask', async () => {
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(Response.json({ format: 'rx-levels' }));
    const manifest = createLevelSource(fetcher).manifest(coadd, 0, new AbortController().signal);

    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    // The build queue starts the freshest ask first: a backoff would age the oldest, nearest asks most.
    await vi.advanceTimersByTimeAsync(2000);
    await expect(manifest).resolves.toEqual({ format: 'rx-levels' });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(fetcher.mock.calls[0][0]).toBe(
        `/levels/1020/${coadd.fileSetName}/manifest.json?finest=0`,
    );
});

test("manifest asks for the scene's finest level", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}));
    await createLevelSource(fetcher).manifest(coadd, 3, new AbortController().signal);
    expect(fetcher.mock.calls[0][0]).toBe(
        `/levels/1020/${coadd.fileSetName}/manifest.json?finest=3`,
    );
});

test('manifest polls again as soon as settled resolves', async () => {
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(Response.json({ format: 'rx-levels' }));
    const build = { settle: () => {} };
    const settled = vi.fn(() => new Promise<void>((resolve) => (build.settle = resolve)));
    const manifest = createLevelSource(fetcher, settled).manifest(
        coadd,
        0,
        new AbortController().signal,
    );

    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledWith(coadd.fileSetName, expect.any(AbortSignal));
    expect(fetcher).toHaveBeenCalledTimes(1);
    // Well inside the 2 s wait.
    build.settle();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetcher).toHaveBeenCalledTimes(2);
    await expect(manifest).resolves.toEqual({ format: 'rx-levels' });
});

test('an abort stops the polling', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => building());
    const abort = new AbortController();
    const manifest = createLevelSource(fetcher).manifest(coadd, 0, abort.signal);
    const settled = expect(manifest).rejects.toThrow();

    await vi.advanceTimersByTimeAsync(1000);
    abort.abort();
    await settled;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetcher).toHaveBeenCalledTimes(1);
});

test("a failed build rejects with the server's reason", async () => {
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response('no block index', { status: 500 }));
    await expect(
        createLevelSource(fetcher).manifest(coadd, 0, new AbortController().signal),
    ).rejects.toThrow(/500.*no block index/);
});

test('chunk returns the values and the mask of one chunk', async () => {
    // f16 1, NaN, −2 and 3, by hand: the encoder's Float16Array is a Node-only type.
    const bits = [0x3c00, 0x7e00, 0xc000, 0x4200];
    const image = { width: 2, height: 2, gutter: 1, data: new Float32Array(4) };
    const bytes = allocChunk(image, F16_CHUNK_MAGIC, Uint16Array.BYTES_PER_ELEMENT);
    new Uint16Array(bytes.buffer, CHUNK_HEADER_BYTES).set(bits);
    const fetcher = chunkFetcher(
        [() => new Response(bytes.buffer as ArrayBuffer)],
        [() => new Response(maskBody(2, 2, [0, 1, 2, 3]))],
    );
    const key = { fileSetName: coadd.fileSetName, level: 3, cx: 0, cy: 1 };

    const chunk = await createLevelSource(fetcher).chunk(coadd, key, new AbortController().signal);

    expect(fetcher.mock.calls.map(([path]) => path)).toEqual([
        `/levels/1020/${coadd.fileSetName}/3/0_1`,
        `/levels/1020/${coadd.fileSetName}/3/0_1.mask`,
    ]);
    expect(chunk.key).toBe(key);
    expect([chunk.width, chunk.height, chunk.gutter]).toEqual([2, 2, 1]);
    // Viewed past the 16-byte header of the fetched buffer itself.
    expect([...chunk.bits]).toEqual(bits);
    expect([chunk.bits.byteOffset, chunk.bits.buffer.byteLength]).toEqual([16, 16 + 4 * 2]);
    expect([...chunk.mask]).toEqual([0, 1, 2, 3]);
});

test('chunk waits out a 202 on both paths and decodes the chunk that follows', async () => {
    const image = { width: 2, height: 1, gutter: 0, data: new Float32Array([1, -2]) };
    const body = encodeF16Chunk(image).buffer as ArrayBuffer;
    const fetcher = chunkFetcher(
        [building, () => new Response(body)],
        [building, () => new Response(maskBody(2, 1, [1, 0]))],
    );
    const chunk = createLevelSource(fetcher).chunk(coadd, chunkKey, new AbortController().signal);

    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(4);
    const decoded = await chunk;
    expect([decoded.width, decoded.height]).toEqual([2, 1]);
    // f16 1 and −2.
    expect([...decoded.bits]).toEqual([0x3c00, 0xc000]);
    expect([...decoded.mask]).toEqual([1, 0]);
});

test('chunk rejects when its mask fails, though its values arrived', async () => {
    const image = { width: 1, height: 1, gutter: 0, data: new Float32Array([1]) };
    const fetcher = chunkFetcher(
        [() => new Response(encodeF16Chunk(image).buffer as ArrayBuffer)],
        [() => new Response('S3 is down', { status: 500 })],
    );
    await expect(
        createLevelSource(fetcher).chunk(coadd, chunkKey, new AbortController().signal),
    ).rejects.toThrow(`${chunkPath}.mask: 500 S3 is down`);
});

test('a failed path stops its sibling polling 202s', async () => {
    const fetcher = chunkFetcher(
        [() => new Response('S3 is down', { status: 500 })],
        Array.from({ length: 40 }, () => building),
    );
    const chunk = createLevelSource(fetcher).chunk(coadd, chunkKey, new AbortController().signal);
    const rejected = expect(chunk).rejects.toThrow(`${chunkPath}: 500 S3 is down`);

    await vi.advanceTimersByTimeAsync(0);
    await rejected;
    await vi.advanceTimersByTimeAsync(60_000);
    // One values request and the mask's first; no mask poll after the failure.
    expect(fetcher).toHaveBeenCalledTimes(2);
});

test('chunk rejects a mask whose size differs from its values', async () => {
    const image = { width: 2, height: 1, gutter: 0, data: new Float32Array([1, -2]) };
    const fetcher = chunkFetcher(
        [() => new Response(encodeF16Chunk(image).buffer as ArrayBuffer)],
        [() => new Response(maskBody(1, 2, [0, 0]))],
    );
    await expect(
        createLevelSource(fetcher).chunk(coadd, chunkKey, new AbortController().signal),
    ).rejects.toThrow(`${chunkPath}.mask: 1x2, values 2x1`);
});

test('edges waits out a 202 and decodes the edges that follow', async () => {
    const image = { width: 2, height: 1, gutter: 0, data: new Float32Array([1, -2]) };
    const body = encodeF32Chunk(image).buffer as ArrayBuffer;
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(new Response(body));
    const edges = createLevelSource(fetcher).edges(coadd, new AbortController().signal);

    await vi.advanceTimersByTimeAsync(2000);
    const decoded = await edges;
    expect([decoded.width, decoded.height, ...decoded.data]).toEqual([2, 1, 1, -2]);
});
