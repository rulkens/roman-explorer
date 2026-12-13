import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A `SkyMesh` uploaded to the device: vertex and index buffers for one chunk or one cell's preview.
 * `id` is the mesh cache's key: a `chunkId`, or the cell name for a preview.
 * `owner` is the fileSetName (chunk) or cell name (preview) a scene change keeps it by.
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
