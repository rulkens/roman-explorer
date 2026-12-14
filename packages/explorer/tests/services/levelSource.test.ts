import {
    CHUNK_HEADER_BYTES,
    F16_CHUNK_MAGIC,
} from '@roman-explorer/data/utils/codec/codec.constants';
import { allocChunk } from '@roman-explorer/data/utils/codec/allocChunk';
import { encodeF16Chunk } from '@roman-explorer/data/utils/codec/encodeF16Chunk';
import { encodeF32Chunk } from '@roman-explorer/data/utils/codec/encodeF32Chunk';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createLevelSource } from '../../src/services/levelSource/levelSource';

const coadd = { program: 1020, fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158' };
const building = () => new Response('', { status: 202, headers: { 'Retry-After': '2' } });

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

test('a chunk body decodes to its bits without a copy', async () => {
    // f16 1, NaN, −2 and 3, by hand: the encoder's Float16Array is a Node-only type.
    const bits = [0x3c00, 0x7e00, 0xc000, 0x4200];
    const image = { width: 2, height: 2, gutter: 1, data: new Float32Array(4) };
    const bytes = allocChunk(image, F16_CHUNK_MAGIC, Uint16Array.BYTES_PER_ELEMENT);
    new Uint16Array(bytes.buffer, CHUNK_HEADER_BYTES).set(bits);
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(bytes.buffer as ArrayBuffer));
    const key = { fileSetName: coadd.fileSetName, level: 3, cx: 0, cy: 1 };

    const chunk = await createLevelSource(fetcher).chunk(coadd, key, new AbortController().signal);

    expect(fetcher.mock.calls[0][0]).toBe(`/levels/1020/${coadd.fileSetName}/3/0_1`);
    expect(chunk.key).toBe(key);
    expect([chunk.width, chunk.height, chunk.gutter]).toEqual([2, 2, 1]);
    // Viewed past the 16-byte header of the fetched buffer itself.
    expect([...chunk.bits]).toEqual(bits);
    expect([chunk.bits.byteOffset, chunk.bits.buffer.byteLength]).toEqual([16, 16 + 4 * 2]);
});

test('chunk waits out a 202 and decodes the chunk that follows', async () => {
    const image = { width: 2, height: 1, gutter: 0, data: new Float32Array([1, -2]) };
    const body = encodeF16Chunk(image).buffer as ArrayBuffer;
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(new Response(body));
    const key = { fileSetName: coadd.fileSetName, level: 0, cx: 0, cy: 0 };
    const chunk = createLevelSource(fetcher).chunk(coadd, key, new AbortController().signal);

    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    const decoded = await chunk;
    expect([decoded.width, decoded.height]).toEqual([2, 1]);
    // f16 1 and −2.
    expect([...decoded.bits]).toEqual([0x3c00, 0xc000]);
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
