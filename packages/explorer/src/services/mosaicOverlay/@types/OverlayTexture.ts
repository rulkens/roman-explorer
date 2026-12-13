/**
 * One resident r32float texture of the overlay (a float chunk or a preview) and its bind group.
 * `owner` is what a scene change keeps it by: the fileSetName (chunk) or `cell|filter` (preview).
 * `boundTo` is the layer buffer the group was built on; the group is rebuilt when that grows.
 * `previewSky` is a preview's own sky (`GreyImage.sky`), null for a float chunk.
 */
export type OverlayTexture = {
    id: string;
    owner: string;
    texture: GPUTexture;
    bindGroup: GPUBindGroup | null;
    boundTo: GPUBuffer | null;
    previewSky: number | null;
};
