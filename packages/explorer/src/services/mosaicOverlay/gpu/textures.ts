import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import { createCache } from '../../cache/createCache';
import type { OverlayTexture } from '../@types/OverlayTexture';
import { LAYER_RECORD_BYTES } from '../mosaicOverlay.constants';
import { chunkId } from '../../../utils/levels/chunkId';

/**
 * The overlay's textures, keyed by `chunkId`: r16float chunks, their f16 bits uploaded as they arrive.
 * Unbounded: the streaming saga evicts chunks.
 */
export function createTextures(device: GPUDevice) {
    const cache = createCache<string, OverlayTexture>();

    function drop(id: string): void {
        cache.get(id)?.texture.destroy();
        cache.delete(id);
    }

    function uploadLevel({ key, width, height, bits }: F16Chunk): void {
        const id = chunkId(key);
        drop(id);
        const texture = device.createTexture({
            size: [width, height],
            format: 'r16float',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        // writeTexture, unlike a buffer copy, needs no 256 B row alignment.
        device.queue.writeTexture(
            { texture },
            bits as ArrayBufferView<ArrayBuffer>,
            { bytesPerRow: width * bits.BYTES_PER_ELEMENT },
            [width, height],
        );
        cache.set(id, { id, owner: key.fileSetName, texture, bindGroup: null, boundTo: null });
    }

    function dropWhere(gone: (texture: OverlayTexture) => boolean): void {
        for (const texture of [...cache.values()]) if (gone(texture)) drop(texture.id);
    }

    return {
        uploadLevel,
        has: (id: string) => cache.has(id),
        evict: (ids: string[]) => ids.forEach(drop),
        /** Keeps only the textures whose owner is in `owners`. */
        retain: (owners: Set<string>) => dropWhere((t) => !owners.has(t.owner)),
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
