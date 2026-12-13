/**
 * `display`: the 48 B row every pass binds; `layers`: one Layer record per draw; `groups`: one Group record per colour
 * group. Records sit 256 B apart (overlayShaders.constants).
 */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
    groups: Float32Array<ArrayBuffer>;
};
