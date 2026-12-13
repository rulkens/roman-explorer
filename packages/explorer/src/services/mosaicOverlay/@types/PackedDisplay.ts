/**
 * A frame's uniforms as bytes for the GPU, packed from a `MosaicDisplay` (`packDisplay`).
 * `display` is the display row every pass but the blur binds (DISPLAY_BYTES).
 * `layers` holds one Layer record per draw; `groups` one Group record per colour group, 256 B apart.
 * `anchors` holds one Anchor record per balance anchor, 32 B apart; empty with balance off.
 * Layouts are in overlayShaders.constants.
 */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
    groups: Float32Array<ArrayBuffer>;
    anchors: Float32Array<ArrayBuffer>;
};
