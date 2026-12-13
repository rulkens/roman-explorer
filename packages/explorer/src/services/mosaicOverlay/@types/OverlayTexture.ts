/**
 * An r32float texture on the device, one chunk or one preview, with its draw bind group.
 * `owner` is the fileSetName (chunk) or `cell|filter` (preview) a scene change keeps it by.
 * `boundTo` is the layer buffer the group was built on; it is rebuilt when that buffer grows.
 */
export type OverlayTexture = {
    id: string;
    owner: string;
    texture: GPUTexture;
    bindGroup: GPUBindGroup | null;
    boundTo: GPUBuffer | null;
};
