import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import { createCache } from '../../cache/createCache';
import type { OverlayTexture } from '../@types/OverlayTexture';
import { LAYER_RECORD_BYTES } from '../mosaicOverlay.constants';
import { chunkId } from '../../../utils/levels/chunkId';

/**
 * The overlay's textures, keyed by `chunkId`: r16float chunks, their f16 bits uploaded as they arrive, each with its
 * r8uint mask beside it.
 * Unbounded: the streaming saga evicts chunks.
 */
export function createTextures(device: GPUDevice) {
    const cache = createCache<string, OverlayTexture>();

    function drop(id: string): void {
        cache.get(id)?.texture.destroy();
        cache.get(id)?.mask.destroy();
        cache.delete(id);
    }

    function upload(
        label: string,
        format: GPUTextureFormat,
        data: Uint16Array | Uint8Array,
        width: number,
        height: number,
    ): GPUTexture {
        const texture = device.createTexture({
            label,
            size: [width, height],
            format,
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        // writeTexture, unlike a buffer copy, needs no 256 B row alignment.
        device.queue.writeTexture(
            { texture },
            data as ArrayBufferView<ArrayBuffer>,
            { bytesPerRow: width * data.BYTES_PER_ELEMENT },
            [width, height],
        );
        return texture;
    }

    function uploadLevel({ key, width, height, bits, mask }: F16Chunk): void {
        const id = chunkId(key);
        drop(id);
        cache.set(id, {
            id,
            owner: key.fileSetName,
            texture: upload('chunk-texture', 'r16float', bits, width, height),
            mask: upload('chunk-mask', 'r8uint', mask, width, height),
            bindGroup: null,
            boundTo: null,
        });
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
                    label: 'accumulate-draw-group',
                    layout,
                    entries: [
                        { binding: 0, resource: { buffer: layers, size: LAYER_RECORD_BYTES } },
                        { binding: 1, resource: entry.texture.createView() },
                        { binding: 2, resource: entry.mask.createView() },
                    ],
                });
                entry.boundTo = layers;
            }
            return entry.bindGroup!;
        },
    };
}
