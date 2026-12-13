import type { LevelChunk } from '@roman-explorer/data/@types/levels/LevelChunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { GreyImage } from '../../../@types/overlay/GreyImage';
import { createCache } from '../../cache/createCache';
import type { DrawSource } from '../@types/DrawSource';
import type { OverlayTexture } from '../@types/OverlayTexture';
import { LAYER_RECORD_BYTES } from '../mosaicOverlay.constants';
import { chunkId } from '../../../utils/levels/chunkId';
import { previewId } from '../utils/previewId';
import { sigmaTexels } from '../utils/sigmaTexels';

/**
 * The overlay's r32float textures, keyed by `chunkId` / `previewId`, and each coadd level's σ grid, keyed
 * `<fileSetName>|σ<level>` and owned by the coadd like its chunks. Unbounded: the streaming saga evicts chunks.
 */
export function createTextures(device: GPUDevice) {
    const cache = createCache<string, OverlayTexture>();
    const sigmaId = (fileSetName: string, level: number) => `${fileSetName}|σ${level}`;
    const noSigma = texture({ width: 1, height: 1, data: new Float32Array([NaN]) });

    function texture({ width, height, data }: LevelImage): GPUTexture {
        const created = device.createTexture({
            size: [width, height],
            format: 'r32float',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        // writeTexture, unlike a buffer copy, needs no 256 B row alignment.
        device.queue.writeTexture(
            { texture: created },
            data as Float32Array<ArrayBuffer>,
            { bytesPerRow: width * 4 },
            [width, height],
        );
        return created;
    }

    function drop(id: string): void {
        cache.get(id)?.texture.destroy();
        cache.delete(id);
    }

    function put(id: string, owner: string, image: LevelImage, previewSky: number | null): void {
        drop(id);
        cache.set(id, {
            id,
            owner,
            texture: texture(image),
            bindGroup: null,
            boundTo: null,
            previewSky,
        });
    }

    function dropWhere(gone: (texture: OverlayTexture) => boolean): void {
        for (const texture of [...cache.values()]) if (gone(texture)) drop(texture.id);
    }

    return {
        uploadLevel: (chunk: LevelChunk) =>
            put(chunkId(chunk.key), chunk.key.fileSetName, chunk, null),
        uploadPreview(cell: string, filter: FilterId, grey: GreyImage): void {
            const id = previewId(cell, filter);
            put(id, id, grey, grey.sky);
        },
        /** A manifest's σ grids, one per level, uploaded once: a coadd's manifest never changes while it stays in the scene. */
        uploadSigma({ coadd: { fileSetName }, sigma }: LevelManifest): void {
            sigma.levels.forEach((_, level) => {
                const id = sigmaId(fileSetName, level);
                if (cache.has(id)) return;
                const data = sigmaTexels(sigma, level);
                put(id, fileSetName, { width: sigma.cells, height: sigma.cells, data }, null);
            });
        },
        has: (id: string) => cache.has(id),
        previewSky: (id: string) => cache.get(id)?.previewSky ?? null,
        evict: (ids: string[]) => ids.forEach(drop),
        /** Keeps only the textures whose owner is in `owners`. */
        retain: (owners: Set<string>) => dropWhere((t) => !owners.has(t.owner)),
        clear: () => dropWhere(() => true),
        /**
         * The draw group of a resident source over `layers` (one record wide; the draw picks it by dynamic offset).
         * It is cached on the chunk's texture, whose id holds the level, so it can only bind that level's σ (the
         * fade's) beside level 0's (the stretch's); a preview, or a level the manifest's σ grid lacks, binds the NaN
         * texture: fixed softness, no fade.
         */
        bindGroup(
            { id, chunk }: DrawSource,
            layout: GPUBindGroupLayout,
            layers: GPUBuffer,
        ): GPUBindGroup {
            const entry = cache.get(id)!;
            if (entry.boundTo !== layers) {
                const [fade, stretch] = chunk
                    ? [chunk.key.level, 0].map(
                          (l) => cache.get(sigmaId(chunk.key.fileSetName, l))?.texture ?? noSigma,
                      )
                    : [noSigma, noSigma];
                entry.bindGroup = device.createBindGroup({
                    layout,
                    entries: [
                        { binding: 0, resource: { buffer: layers, size: LAYER_RECORD_BYTES } },
                        { binding: 1, resource: entry.texture.createView() },
                        { binding: 2, resource: fade.createView() },
                        { binding: 3, resource: stretch.createView() },
                    ],
                });
                entry.boundTo = layers;
            }
            return entry.bindGroup!;
        },
    };
}
