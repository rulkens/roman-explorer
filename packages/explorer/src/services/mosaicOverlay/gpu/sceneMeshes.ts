import type { SkyMesh } from '../../../@types/overlay/SkyMesh';
import { createCache } from '../../cache/createCache';
import type { DrawSource } from '../@types/DrawSource';
import type { GpuMesh } from '../@types/GpuMesh';
import { MESH_GRID } from '../mosaicOverlay.constants';
import { chunkMesh } from '../utils/chunkMesh';

/** Device meshes, built on a source's first draw: one per chunk, keyed `chunkId`. */
export function createSceneMeshes(device: GPUDevice) {
    const cache = createCache<string, GpuMesh>();

    function buffer(label: string, data: Float32Array | Uint32Array, usage: number): GPUBuffer {
        const b = device.createBuffer({
            label,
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
            offsets: buffer('mesh-offsets', mesh.offsets, GPUBufferUsage.VERTEX),
            uv: buffer('mesh-uv', mesh.uv, GPUBufferUsage.VERTEX),
            indices: buffer('mesh-indices', mesh.indices, GPUBufferUsage.INDEX),
            indexCount: mesh.indices.length,
        };
        cache.set(id, uploaded);
        return uploaded;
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
        of({ id, chunk }: DrawSource): GpuMesh {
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
    };
}
