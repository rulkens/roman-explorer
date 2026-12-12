import { PREVIEW_CACHE_LIMIT } from '../../utils/mosaic/mosaic.constants';
import type { PreviewCacheEntry } from '../../@types/mosaic/PreviewCacheEntry';
import { createCache } from '../cache/createCache';

const entries = createCache<string, PreviewCacheEntry>(PREVIEW_CACHE_LIMIT);

async function load(url: string, signal: AbortSignal): Promise<Blob> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    return response.blob();
}

/** A preview PNG, from memory when seen before or already on its way. An aborted or failed fetch is never kept. */
export async function fetchPreview(url: string, signal: AbortSignal): Promise<Blob> {
    let entry = entries.get(url);
    if (!entry || (entry.signal.aborted && !entry.done)) {
        const started: PreviewCacheEntry = { blob: load(url, signal), signal, done: false };
        started.blob.then(
            () => (started.done = true),
            () => {},
        );
        started.blob.catch(() => {
            if (entries.get(url) === started) entries.delete(url);
        });
        entries.set(url, started);
        entry = started;
    }
    try {
        return await entry.blob;
    } catch (error) {
        // We joined a fetch that another run's cancel aborted; this run is still live, so go again.
        if (entry.signal.aborted && !entry.done && !signal.aborted)
            return fetchPreview(url, signal);
        throw error;
    }
}
