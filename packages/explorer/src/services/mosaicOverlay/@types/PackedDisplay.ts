/**
 * `display`: the display row every pass but the blur binds (DISPLAY_BYTES); `layers`: one Layer record per draw; `groups`: one
 * Group record per colour group, records 256 B apart; `anchors`: one Anchor record per balance anchor, 32 B apart,
 * empty with balance off (overlayShaders.constants).
 */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
    groups: Float32Array<ArrayBuffer>;
    anchors: Float32Array<ArrayBuffer>;
};
