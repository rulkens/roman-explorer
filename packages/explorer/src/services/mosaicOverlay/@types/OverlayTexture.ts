/**
 * One resident texture of the overlay and its draw bind group: a chunk's r16float.
 * `owner` is what a scene change keeps it by: the chunk's fileSetName.
 * `boundTo` is the layer buffer the group was built on; the group is rebuilt when that buffer grows.
 */
export type OverlayTexture = {
    id: string;
    owner: string;
    texture: GPUTexture;
    bindGroup: GPUBindGroup | null;
    boundTo: GPUBuffer | null;
};
