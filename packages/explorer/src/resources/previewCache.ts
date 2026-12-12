import { PREVIEW_CACHE_LIMIT } from '../utils/mosaic/mosaic.constants';

const blobs = new Map<string, Blob>();

/** A preview PNG, from memory when seen before. An aborted or failed fetch is never cached. */
export async function fetchPreview(url: string, signal: AbortSignal): Promise<Blob> {
    const hit = blobs.get(url);
    if (hit) return hit;
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    const blob = await response.blob();
    blobs.set(url, blob);
    if (blobs.size > PREVIEW_CACHE_LIMIT) blobs.delete(blobs.keys().next().value!);
    return blob;
}
