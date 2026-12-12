import { PREVIEW_CACHE_LIMIT } from '../utils/mosaic/mosaic.constants';

// Holds the promise, not the blob, so channels that want the same preview at the same moment share one fetch.
type Entry = { blob: Promise<Blob>; signal: AbortSignal };
const entries = new Map<string, Entry>();

async function load(url: string, signal: AbortSignal): Promise<Blob> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    return response.blob();
}

/** A preview PNG, from memory when seen before or already on its way. An aborted or failed fetch is never kept. */
export async function fetchPreview(url: string, signal: AbortSignal): Promise<Blob> {
    let entry = entries.get(url);
    if (!entry || entry.signal.aborted) {
        const started: Entry = { blob: load(url, signal), signal };
        started.blob.catch(() => {
            if (entries.get(url) === started) entries.delete(url);
        });
        entries.set(url, started);
        if (entries.size > PREVIEW_CACHE_LIMIT) entries.delete(entries.keys().next().value!);
        entry = started;
    }
    try {
        return await entry.blob;
    } catch (error) {
        // We joined a fetch that another run's cancel aborted; this run is still live, so go again.
        if (entry.signal.aborted && !signal.aborted) return fetchPreview(url, signal);
        throw error;
    }
}
