import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { GreyImage } from '../../../@types/overlay/GreyImage';
import { createCache } from '../../cache/createCache';
import type { OverlayTexture } from '../@types/OverlayTexture';
import { LAYER_RECORD_BYTES } from '../mosaicOverlay.constants';
import { chunkId } from '../../../utils/levels/chunkId';
import { previewId } from '../utils/previewId';

/**
 * The overlay's textures, keyed by `chunkId` / `previewId`: r16float chunks (their f16 bits uploaded as they arrive)
 * and r32float previews. Unbounded: the streaming saga evicts chunks.
 */
export function createTextures(device: GPUDevice) {
    const cache = createCache<string, OverlayTexture>();

    function drop(id: string): void {
        cache.get(id)?.texture.destroy();
        cache.delete(id);
    }

    function put(
        id: string,
        owner: string,
        { width, height }: GreyImage | F16Chunk,
        texels: Float32Array | Uint16Array,
        format: GPUTextureFormat,
        previewSky: number | null,
    ): void {
        drop(id);
        const texture = device.createTexture({
            size: [width, height],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        // writeTexture, unlike a buffer copy, needs no 256 B row alignment.
        device.queue.writeTexture(
            { texture },
            texels as ArrayBufferView<ArrayBuffer>,
            { bytesPerRow: width * texels.BYTES_PER_ELEMENT },
            [width, height],
        );
        cache.set(id, { id, owner, texture, bindGroup: null, boundTo: null, previewSky });
    }

    function dropWhere(gone: (texture: OverlayTexture) => boolean): void {
        for (const texture of [...cache.values()]) if (gone(texture)) drop(texture.id);
    }

    return {
        uploadLevel: (chunk: F16Chunk) =>
            put(chunkId(chunk.key), chunk.key.fileSetName, chunk, chunk.bits, 'r16float', null),
        uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void {
            const id = previewId(cell, filter);
            put(id, id, grey, grey.data, 'r32float', grey.sky);
        },
        has: (id: string) => cache.has(id),
        previewSky: (id: string) => cache.get(id)?.previewSky ?? null,
        evict: (ids: string[]) => ids.forEach(drop),
        /** Keeps only the textures whose owner is in `owners`. */
        retain: (owners: Set<string>) => dropWhere((t) => !owners.has(t.owner)),
        clear: () => dropWhere(() => true),
        /** The draw group of a resident texture over `layers` (one record wide; the draw picks it by dynamic offset). */
        bindGroup(id: string, layout: GPUBindGroupLayout, layers: GPUBuffer): GPUBindGroup {
            const entry = cache.get(id)!;
            if (entry.boundTo !== layers) {
                entry.bindGroup = device.createBindGroup({
                    layout,
                    entries: [
                        { binding: 0, resource: { buffer: layers, size: LAYER_RECORD_BYTES } },
                        { binding: 1, resource: entry.texture.createView() },
                    ],
                });
                entry.boundTo = layers;
            }
            return entry.bindGroup!;
        },
    };
}
