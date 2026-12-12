import type { SkyMesh } from '../../../@types/overlay/SkyMesh';
import { createCache } from '../../cache/createCache';
import type { DrawSource } from '../@types/DrawSource';
import type { GpuMesh } from '../@types/GpuMesh';
import { MESH_GRID, PREVIEW_CORE_INSET } from '../mosaicOverlay.constants';
import { chunkMesh } from '../utils/chunkMesh';
import { previewMesh } from '../utils/previewMesh';

/** Device meshes, built on a source's first draw: one per chunk (keyed `chunkId`) and one per cell's preview (keyed by cell name). */
export function createSceneMeshes(device: GPUDevice) {
    const cache = createCache<string, GpuMesh>();

    function buffer(data: Float32Array | Uint32Array, usage: number): GPUBuffer {
        const b = device.createBuffer({
            size: data.byteLength,
            usage: usage | GPUBufferUsage.COPY_DST,
        });
        device.queue.writeBuffer(b, 0, data as Float32Array<ArrayBuffer>);
        return b;
    }

    function upload(id: string, owner: string, mesh: SkyMesh): GpuMesh {
        const uploaded: GpuMesh = {
            id,
            owner,
            anchor: mesh.anchor,
            offsets: buffer(mesh.offsets, GPUBufferUsage.VERTEX),
            uv: buffer(mesh.uv, GPUBufferUsage.VERTEX),
            indices: buffer(mesh.indices, GPUBufferUsage.INDEX),
            indexCount: mesh.indices.length,
        };
        cache.set(id, uploaded);
        return uploaded;
    }

    function previewSkyMesh({ corners }: DrawSource['cell']): SkyMesh {
        const mesh = previewMesh(corners, PREVIEW_CORE_INSET, MESH_GRID);
        // Preview texture row 0 is the PNG's north edge, uv's t runs north from the south edge: v = 1 - t.
        for (let n = 1; n < mesh.uv.length; n += 2) mesh.uv[n] = 1 - mesh.uv[n];
        return mesh;
    }

    function drop(id: string): void {
        const mesh = cache.get(id);
        if (!mesh) return;
        [mesh.offsets, mesh.uv, mesh.indices].forEach((b) => b.destroy());
        cache.delete(id);
    }

    function dropWhere(gone: (mesh: GpuMesh) => boolean): void {
        for (const mesh of [...cache.values()]) if (gone(mesh)) drop(mesh.id);
    }

    return {
        of({ id, cell, chunk }: DrawSource): GpuMesh {
            if (!chunk)
                return cache.get(cell.name) ?? upload(cell.name, cell.name, previewSkyMesh(cell));
            const { wcs, chunkPx, corePx } = chunk.manifest;
            return (
                cache.get(id) ??
                upload(
                    id,
                    chunk.key.fileSetName,
                    chunkMesh(wcs, chunk.key, chunkPx, corePx, MESH_GRID),
                )
            );
        },
        evict: (ids: string[]) => ids.forEach(drop),
        /** Keeps only the meshes whose owner is in `owners`. */
        retain: (owners: Set<string>) => dropWhere((m) => !owners.has(m.owner)),
        clear: () => dropWhere(() => true),
    };
}
