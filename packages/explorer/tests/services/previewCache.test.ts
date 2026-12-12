import { afterEach, expect, test, vi } from 'vitest';
import { fetchPreview } from '../../src/services/previewCache/previewCache';

const ok = () => new Response(new Blob(['png']));
let n = 0;
const coadd = () => ({ program: 1, fileSetName: `preview_${n++}` });

afterEach(() => vi.unstubAllGlobals());

test('layers that share a preview share one fetch', async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal('fetch', fetchMock);
    const u = coadd();
    const signal = new AbortController().signal;
    const blobs = await Promise.all([
        fetchPreview(u, signal),
        fetchPreview(u, signal),
        fetchPreview(u, signal),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(blobs[0]).toBe(blobs[2]);
});

test('a failed fetch is not remembered, so a retry goes out again', async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response('', { status: 404 }))
        .mockResolvedValueOnce(ok());
    vi.stubGlobal('fetch', fetchMock);
    const u = coadd();
    const signal = new AbortController().signal;
    await expect(fetchPreview(u, signal)).rejects.toThrow('404');
    await expect(fetchPreview(u, signal)).resolves.toBeInstanceOf(Blob);
    expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('a live run that joined a fetch cancelled by another run fetches afresh', async () => {
    const cancelled = new AbortController();
    const fetchMock = vi.fn((_: string, init: RequestInit) =>
        init.signal!.aborted || fetchMock.mock.calls.length === 1
            ? new Promise<Response>((_, reject) =>
                  init.signal!.addEventListener('abort', () => reject(new Error('aborted'))),
              )
            : Promise.resolve(ok()),
    );
    vi.stubGlobal('fetch', fetchMock);
    const u = coadd();
    const first = fetchPreview(u, cancelled.signal).catch(() => 'gone');
    const second = fetchPreview(u, new AbortController().signal);
    cancelled.abort();
    expect(await first).toBe('gone');
    await expect(second).resolves.toBeInstanceOf(Blob);
});

test('a preview that finished before its run was cancelled is still served from memory', async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal('fetch', fetchMock);
    const u = coadd();
    const run = new AbortController();
    await fetchPreview(u, run.signal);
    run.abort();
    await fetchPreview(u, new AbortController().signal);
    expect(fetchMock).toHaveBeenCalledTimes(1);
});
