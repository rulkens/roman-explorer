/**
 * A frame's uniforms as bytes for the GPU, packed from a `MosaicDisplay` (`packDisplay`).
 * `display` is the display row every pass binds (DISPLAY_BYTES).
 * `layers` holds one Layer record per draw; `groups` one Group record per colour group.
 * Records sit RECORD_STRIDE_BYTES (256 B) apart; layouts in overlayShaders.constants.
 */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
    groups: Float32Array<ArrayBuffer>;
};
