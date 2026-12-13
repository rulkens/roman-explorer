/**
 * An r32float texture and its draw bind group. `owner` is the fileSetName (chunk, σ grid) or `cell|filter` (preview) a scene
 * change keeps it by; `boundTo` is the layer buffer the group was built on, rebuilt when that buffer grows. `previewSky`
 * is a preview's own sky (`GreyImage.sky`), null for a float chunk. A σ grid's entry never gets a bind group: chunks bind
 * its texture in theirs.
 */
export type OverlayTexture = {
    id: string;
    owner: string;
    texture: GPUTexture;
    bindGroup: GPUBindGroup | null;
    boundTo: GPUBuffer | null;
    previewSky: number | null;
};
