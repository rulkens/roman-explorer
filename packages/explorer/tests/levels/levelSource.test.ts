import { encodeF16Chunk } from '@roman-explorer/data/utils/codec/encodeF16Chunk';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createLevelSource } from '../../src/services/levelSource/levelSource';

const coadd = { program: 1020, fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158' };
const building = () => new Response('', { status: 202, headers: { 'Retry-After': '2' } });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('a 202 is polled with Retry-After, doubling, then resolves', async () => {
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(building())
        .mockResolvedValueOnce(Response.json({ format: 'rx-levels' }));
    const manifest = createLevelSource(fetcher).manifest(coadd, new AbortController().signal);

    await vi.advanceTimersByTimeAsync(1999);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    // The second wait doubles to 4 s.
    await vi.advanceTimersByTimeAsync(3999);
    expect(fetcher).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    await expect(manifest).resolves.toEqual({ format: 'rx-levels' });
    expect(fetcher.mock.calls[0][0]).toBe(`/levels/1020/${coadd.fileSetName}/manifest.json`);
});

test('an abort stops the polling', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => building());
    const abort = new AbortController();
    const manifest = createLevelSource(fetcher).manifest(coadd, abort.signal);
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
        createLevelSource(fetcher).manifest(coadd, new AbortController().signal),
    ).rejects.toThrow(/500.*no block index/);
});

test('a chunk body decodes to its bits without a copy', async () => {
    const data = new Float32Array([1, NaN, -2, 3]);
    const bytes = encodeF16Chunk({ width: 2, height: 2, gutter: 1, data });
    const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(bytes.buffer as ArrayBuffer));
    const key = { fileSetName: coadd.fileSetName, level: 3, cx: 0, cy: 1 };

    const chunk = await createLevelSource(fetcher).chunk(coadd, key, new AbortController().signal);

    expect(fetcher.mock.calls[0][0]).toBe(`/levels/1020/${coadd.fileSetName}/3/0_1`);
    expect(chunk.key).toBe(key);
    expect([chunk.width, chunk.height, chunk.gutter]).toEqual([2, 2, 1]);
    // f16 1, NaN, −2 and 3, viewed past the 16-byte header of the fetched buffer itself.
    expect([chunk.bits[0], chunk.bits[2], chunk.bits[3]]).toEqual([0x3c00, 0xc000, 0x4200]);
    expect(chunk.bits[1] & 0x7fff).toBeGreaterThan(0x7c00);
    expect([chunk.bits.byteOffset, chunk.bits.buffer.byteLength]).toEqual([16, 16 + 4 * 2]);
});
