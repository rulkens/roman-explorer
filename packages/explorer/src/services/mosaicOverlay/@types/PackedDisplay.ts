/**
 * A MosaicDisplay packed into the overlay's uniform buffers for one frame (`packDisplay`).
 * `display` is the 32 B row both passes bind.
 * `layers` holds one Layer record per draw, 256 B apart (layouts: overlayShaders.constants).
 */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
};
