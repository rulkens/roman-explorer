import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { PreviewCacheEntry } from '../../@types/cache/PreviewCacheEntry';
import type { GreyImage } from '../../@types/overlay/GreyImage';
import { PREVIEW_CACHE_LIMIT, PREVIEW_GREY_PX } from '../../utils/mosaic/mosaic.constants';
import { previewGrey } from '../../utils/mosaic/previewGrey';
import { createCache } from '../cache/createCache';
import { previewUrl } from './utils/previewUrl';

const entries = createCache<string, PreviewCacheEntry>(PREVIEW_CACHE_LIMIT);

async function load(url: string, signal: AbortSignal): Promise<Blob> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    return response.blob();
}

/** A coadd's preview PNG, from memory when seen before or already on its way. An aborted or failed fetch is never kept. */
export async function fetchPreview(coadd: CoaddRef, signal: AbortSignal): Promise<Blob> {
    const url = previewUrl(coadd);
    let entry = entries.get(url);
    if (!entry || (entry.signal.aborted && !entry.done)) {
        const started: PreviewCacheEntry = { blob: load(url, signal), signal, done: false };
        started.blob.then(
            () => (started.done = true),
            () => {
                if (entries.get(url) === started) entries.delete(url);
            },
        );
        entries.set(url, started);
        entry = started;
    }
    try {
        return await entry.blob;
    } catch (error) {
        // We joined a fetch that another run's cancel aborted; this run is still live, so go again.
        if (entry.signal.aborted && !entry.done && !signal.aborted)
            return fetchPreview(coadd, signal);
        throw error;
    }
}

/** A coadd's preview decoded at PREVIEW_GREY_PX into the overlay's grey texture. */
export async function fetchPreviewGrey(coadd: CoaddRef, signal: AbortSignal): Promise<GreyImage> {
    const bitmap = await createImageBitmap(await fetchPreview(coadd, signal), {
        resizeWidth: PREVIEW_GREY_PX,
        resizeHeight: PREVIEW_GREY_PX,
    });
    const context = new OffscreenCanvas(PREVIEW_GREY_PX, PREVIEW_GREY_PX).getContext('2d', {
        willReadFrequently: true,
    })!;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return previewGrey(context.getImageData(0, 0, PREVIEW_GREY_PX, PREVIEW_GREY_PX));
}
