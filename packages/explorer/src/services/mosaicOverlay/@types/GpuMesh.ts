import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A `SkyMesh` uploaded to the device: vertex and index buffers for one chunk.
 * `id` is the mesh cache's key, the chunk's `chunkId`.
 * `owner` is the chunk's fileSetName, which a scene change keeps it by.
 */
export type GpuMesh = {
    id: string;
    owner: string;
    anchor: Vec3;
    offsets: GPUBuffer;
    uv: GPUBuffer;
    indices: GPUBuffer;
    indexCount: number;
};
